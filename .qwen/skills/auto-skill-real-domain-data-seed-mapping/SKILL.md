---
name: real-domain-data-seed-mapping
description: Map real-world structured data (from a report/document/spreadheet) into an existing Laravel schema's enums and relationships — classification→enum mapping, dedup, creative field reuse, leader hierarchy, training enrollments, and verification gotchas.
source: auto-skill
extracted_at: '2026-07-02T13:36:15.632Z'
---

# Map Real Domain Data into Existing Laravel Schema

When the user provides real church/organization data (a monitoring report, spreadsheet export, structured markdown) and wants it seeded into an existing Laravel app, the source data's domain model rarely matches the schema's enums 1:1. This skill covers the full mapping process: building a classification→enum table, handling data quality issues, reusing fields creatively, and verifying the result.

## When to apply

- User provides a structured document/report (markdown, CSV, pasted table) containing real people, groups, classifications, or training data
- The existing schema has different enums than the source data's codes
- You need to set up relationships (group assignments, leader hierarchies) from roster data
- Training/program enrollments need to be stored but there's no dedicated table

## Step 1 — Build the classification→enum mapping table

Read the source data's data dictionary / legend. Map each source classification to the schema's existing enums. Document this as a table so the user can verify the mapping.

Example (source: Functional/Feasible/Foundational → schema: status + growth_stage + church_role):

| Source Classification | Source Status Code | → status | → growth_stage | → church_role |
|---|---|---|---|---|
| Functional L (Leader) | L | member | leader_ready | Life Group Leader |
| Functional PL (Potential Leader) | PL | member | serving | Potential Leader |
| Feasible Active | A | attendee | growing | — |
| Feasible Inactive | IA | attendee | connected | — |
| Feasible Did Not Continue | DC | visitor | new | — |
| Foundational LGM | LGM | attendee | new | — |
| Foundational other | — | visitor | new | — |

**Key decisions:**
- Active members map to a higher growth_stage than inactive (A→growing, IA→connected) — reflects engagement level
- "Did Not Continue" maps to visitor/new — they disengaged
- LGM-tagged foundational members get `attendee` status (they're in a group), untagged get `visitor`

## Step 2 — Deduplicate across source lists

Source documents often list the same person in multiple sections (e.g., someone tracked at two discipleship stages). Before seeding:

1. Collect all names across all source sections
2. Find duplicates (case-insensitive, also check spelling variants like "Villanueva" vs "Villenuva")
3. Keep the person in their highest/most-established classification, remove from lower lists
4. Document the dedup count (e.g., "2 names appeared in both Functional and Feasible — removed from Feasible")

The source data's own "Data Quality Notes" section often flags these — read it carefully.

## Step 3 — Reuse existing fields creatively

When the source data has attributes that don't map to dedicated columns, store them in existing flexible fields:

| Source attribute | Store in | How |
|---|---|---|
| Classification (Functional/Feasible/Foundational) | `notes` | `"Functional \| Leader"` or `"Feasible \| Active"` |
| Role label (LG Leader / Potential Leader) | `church_role` | Direct string value |
| Training track enrollment | `lesson_member` pivot | Create lessons with a new `track` value (e.g., `'kenosis'`), enroll members with `completed_at = null` (enrolled, not completed) |
| Follow-up status (OG/D/LGM) | `notes` | Append to classification: `"Foundational \| On-going Follow-up"` |

**Adding a new lesson track:** Lessons table already has a `track` string column (not enum — `ponytail:` design choice for exactly this reason). Add new track definitions to `BaseDataSeeder`:

```php
$kenosisLessons = [
    ['name' => 'Kenosis ANT', 'track' => 'kenosis', 'sort_order' => 1],
    ['name' => 'Kenosis ELEPHANT', 'track' => 'kenosis', 'sort_order' => 3],
    // ...
];
foreach ($kenosisLessons as $data) {
    Lesson::firstOrCreate(
        ['name' => $data['name'], 'track' => $data['track']],
        $data
    );
}
```

## Step 4 — Create groups and leaders first (order matters)

Relationships require IDs, so create in dependency order:

1. **Groups** — create all groups first (no FK dependencies)
2. **Leaders** — create leader members, assign each as their group's `coordinator_id`
3. **Group members** — create with `group_id` and `leader_id` pointing to the leader
4. **Ungrouped members** — create without group/leader

For members in the source roster without a formal group assignment, use **round-robin distribution** across all groups:

```php
foreach ($unassignedPlgls as $i => $plglName) {
    $gi = $i % 16;  // round-robin across 16 groups
    Member::create([
        'name' => $plglName,
        'group_id' => $groups[$gi]->id,
        'leader_id' => $leaders[$gi]->id,
        // ...
    ]);
}
```

## Step 5 — Remove conflicting seeder logic

When you set real data during member creation (e.g., `church_role = 'Life Group Leader'`), check whether other seeders overwrite it. A common pattern: `DiscipleshipSeeder` assigns fake org-chart titles to leaders AFTER creation. Remove or guard that section — otherwise your real church_role values get clobbered.

Grep for the field:

```bash
grep -rn "church_role" database/seeders/
```

## Step 6 — Seed training enrollments as lesson pivot data

For each training track in the source data, map student names to member records by name and attach:

```php
$kenosisMap = [
    'Kenosis ANT' => ['Rhiona', 'Jerome Luna', 'Charlotte Odero'],
    'Kenosis MTC' => ['Deborah Mejilla', 'Ailene Tumobo', 'Ps. Merlin'],
    // ...
];

foreach ($kenosisMap as $lessonName => $studentNames) {
    $lesson = Lesson::where('name', $lessonName)->first();
    if (! $lesson) continue;

    foreach ($studentNames as $studentName) {
        $member = Member::where('name', $studentName)->first();
        if (! $member) continue;  // skip unmatched names

        $lesson->members()->attach($member->id, [
            'completed_at' => null,  // enrolled, not completed
            'completed_by' => null,
        ]);
    }
}
```

**Note:** Some source names won't match any member (spelling variants, nicknames not in the member list). Skip silently and count the skips. The `lesson_member` pivot has a `unique(['lesson_id', 'member_id'])` constraint, so a member enrolled in multiple tracks is fine — but the same member can't be enrolled in the same track twice.

## Step 7 — Verify (avoiding common Docker/Laravel verification traps)

### DO NOT use `php artisan tinker --execute`

It hangs inside Docker and times out after 120s with no output. This is a known issue with PsySH in the PHP CLI Docker image.

### DO NOT use `php artisan db:show --counts`

It requires the `intl` PHP extension, which is NOT installed in the default `php:8.x-cli` Docker image. Throws `RuntimeException: The "intl" PHP extension is required`.

### DO use `mysql` CLI directly via docker compose

```bash
docker compose exec mysql mysql -uroot -psecret church_portal -e "SELECT COUNT(*) AS members FROM members;"
```

**Password gotcha:** The MySQL password is in `docker-compose.yml` under `MYSQL_ROOT_PASSWORD`, NOT in `.env`. It's typically `secret`, not the Laravel app's DB_PASSWORD. Grep for it:

```bash
grep MYSQL_ROOT_PASSWORD docker-compose.yml
```

### `groups` is a MySQL reserved word

You CANNOT use `SELECT ... FROM groups` or even `SELECT COUNT(*) FROM groups` without backticks. In a shell one-liner, backtick escaping is fragile. Two workarounds:

**Option A — Pipe from a SQL file (most reliable):**

```bash
# Write SQL to a temp file, pipe it in
cat > backend/_verify.sql << 'EOF'
SELECT id, name, coordinator_id FROM `groups`;
SELECT name, status, growth_stage, church_role, notes FROM members LIMIT 5;
EOF
docker compose exec -T mysql mysql -uroot -psecret church_portal < backend/_verify.sql
```

**Option B — Separate queries, avoid the `groups` table name:**

```bash
docker compose exec mysql mysql -uroot -psecret church_portal -e "SELECT COUNT(*) FROM members; SELECT COUNT(*) FROM growth_logs; SELECT COUNT(*) FROM lesson_member;"
```

### Verify counts against source totals

| Metric | Source total | Should match |
|---|---|---|
| Total members | 154 (minus dedup) | `SELECT COUNT(*) FROM members` |
| Groups | 16 | `SELECT COUNT(*) FROM \`groups\`` |
| Leaders | 16 | `SELECT COUNT(*) FROM members WHERE growth_stage='leader_ready'` |
| Potential leaders | 54 | `SELECT COUNT(*) FROM members WHERE growth_stage='serving'` |
| With group assignment | — | `SELECT COUNT(*) FROM members WHERE group_id IS NOT NULL` |
| With leader hierarchy | — | `SELECT COUNT(*) FROM members WHERE leader_id IS NOT NULL` |
| Training enrollments | — | `SELECT COUNT(*) FROM lesson_member WHERE completed_at IS NULL` |

If member count is 2 less than source total, that's the dedup — expected.

## Step 8 — Run Pint on modified seeders

```bash
docker compose exec backend ./vendor/bin/pint database/seeders/DemoSeeder.php database/seeders/BaseDataSeeder.php database/seeders/DiscipleshipSeeder.php
```

`--dirty` flag only catches git-tracked changes; newly created files need explicit paths.

## Files touched (typical)

| File | Change |
|---|---|
| `BaseDataSeeder.php` | Add new lesson track definitions (training programs) |
| `DemoSeeder.php` | Replace factory-generated members with real data arrays + mapping logic |
| `DiscipleshipSeeder.php` | Remove sections that overwrite real fields (e.g., fake church_role assignments) |

## Checklist

- [ ] Classification→enum mapping table built and documented
- [ ] Duplicates across source lists identified and removed (highest classification wins)
- [ ] Groups created before members (FK dependency order)
- [ ] Leaders created with `coordinator_id` set on their group
- [ ] Group members created with `group_id` + `leader_id`
- [ ] Unassigned members round-robin distributed across groups
- [ ] Source-specific attributes stored in `notes`, `church_role`, or new lesson tracks
- [ ] Training enrollments attached as lesson pivot rows (`completed_at = null`)
- [ ] Conflicting seeder logic removed (grep for overwritten fields)
- [ ] Verified via `mysql` CLI (NOT tinker, NOT db:show)
- [ ] Counts match source totals (accounting for dedup)
- [ ] Pint run on modified seeder files
