---
name: scrub-real-data-from-seeders
description: Scrub real member/person data from Laravel seeders AND frontend mock data — replace hardcoded names with Faker/generic labels while preserving enums, category bindings, type definitions, and data structure shape. Covers name-based member lookups, localStorage defaults in React components, and hardcoded coordinator/officiant names in page UI.
source: auto-skill
extracted_at: '2026-07-02T14:38:05.529Z'
---

# Scrub Real Data from Laravel Seeders + Frontend Mock Data (Keep Enums/Types/Categories)

When a seeder was previously populated with real names from a document/report (e.g., a church monitoring report with actual member names), and the user wants all real member data removed while keeping the structural scaffolding (enums, category bindings, type definitions), this is the reverse of `real-domain-data-seed-mapping`. The goal: the seeder still produces realistic demo data with the same data shape, but no real person is identifiable.

**Critical:** Scrubbing seeders alone is NOT sufficient. The same real names are typically also hardcoded throughout the frontend as mock data in page components, localStorage default arrays, coordinator labels, placeholder text, and constitution/about page prose. If you skip the frontend, the user will say "I still see old seed" — they're seeing localStorage-cached or hardcoded frontend mock values, not the database.

## When to apply

- User says "remove seed data" / "scrub member data" / "replace real names" in seeders
- Real names from a source document were hardcoded into seeder arrays
- The source file (`_temp/church_seed_data.md` or similar) still exists and contains real PII
- The seeder was built by mapping a real report into seed arrays (see `real-domain-data-seed-mapping` skill)

## What stays vs what goes

### KEEP (structural scaffolding — enums, categories, types)

| Category | Examples | Why it stays |
|---|---|---|
| **Enum values** | `A`, `IA`, `DC` (engagement); `LGM`, `OG`, `D` (follow-up); growth stages, member statuses | These are schema enums, not personal data |
| **Enum→field mappings** | `$engMap = ['A' => ['attendee', 'growing', 'Active'], ...]` | Binding logic between source codes and schema columns |
| **Category lists** | `$expenseCategories = ['Utilities', 'Rent', ...]` | Reference data, not PII |
| **Type definitions** | Event types (`worship`, `cell_group`, `encounter`), giving types (`tithe`, `offering`, `donation`), ministry roles | Schema enums |
| **Track/lesson names** | `Kenosis ANT`, `Kenosis ELEPHANT`, `Kenosis DOVE`, etc. | Type definitions, not personal data |
| **Data counts** | 16 groups, 55 feasible, 27 foundational | Preserve the data shape so downstream code works |
| **Array structure** | `['name' => ..., 'eng' => ...]` tuples | Downstream code indexes into these |
| **Round-robin logic** | `$gi = $i % 16` for unassigned members | Distribution algorithm |
| **Faker config** | `fake()->numerify('09#########')`, `fake()->optional(0.5)->email()` | Already Faker — keep the locale/format |

### REMOVE (real member data)

| Category | Examples | Replacement |
|---|---|---|
| **Hardcoded names** | `'Ps. Merlin'`, `'John Cubol'`, `'Ailene Tumobo'` | `fake()->name()` |
| **Name→member lookups** | `Member::where('name', $studentName)->first()` | `$servingMembers->shuffle()->take(rand(3, 14))` |
| **Specific member→track mappings** | `$kenosisMap = ['Kenosis ANT' => ['Rhiona', 'Jerome', ...]]` | Iterate track names, randomly select members |
| **Source file** | `_temp/church_seed_data.md` | Delete if untracked by git |
| **Real notification names** | `'John Smith has not attended...'` | `fake()->name().' has not attended...'` |

## Step 1 — Convert hardcoded name arrays to Faker generators

Replace static name lists with `collect(range(1, N))->map()`:

```php
// BEFORE — real names hardcoded
$lifeGroupData = [
    ['leader' => 'Ps. Merlin', 'plgls' => ['John Cubol', 'Tito Meng']],
    ['leader' => 'Ps. Ann', 'plgls' => ['Nicole Nierva', 'Kristian Tillar']],
    // ... 14 more rows of real names
];

// AFTER — Faker names, same structure and count
$lifeGroupData = collect(range(1, 16))->map(fn () => [
    'leader' => fake()->name(),
    'plgls' => collect(range(1, rand(1, 2)))->map(fn () => fake()->name())->all(),
])->all();
```

For tuples with enum values, keep the enum but Faker the name:

```php
// BEFORE
$feasibleMembers = [
    ['name' => 'Yuan', 'eng' => 'IA'], ['name' => 'Carlo', 'eng' => 'A'], ...
];

// AFTER — random enum from the valid set, Faker name
$feasibleMembers = collect(range(1, 55))->map(fn () => [
    'name' => fake()->name(),
    'eng' => fake()->randomElement(['A', 'IA', 'DC']),
])->all();
```

## Step 2 — Convert name-based member lookups to random selection

This is the non-trivial part. When training enrollments or pivot data were built by looking up members by name:

```php
// BEFORE — name-based lookup (breaks once names are Faker-generated)
$kenosisMap = [
    'Kenosis ANT' => ['Rhiona', 'Jerome Luna', 'Charlotte Odero'],
    'Kenosis MTC' => ['Deborah Mejilla', 'Ailene Tumobo', 'Ps. Merlin'],
];

foreach ($kenosisMap as $lessonName => $studentNames) {
    $lesson = Lesson::where('name', $lessonName)->first();
    foreach ($studentNames as $studentName) {
        $member = Member::where('name', $studentName)->first();  // ← returns null now!
        $lesson->members()->attach($member->id, [...]);
    }
}

// AFTER — iterate track names (types), randomly select members
$kenosisTracks = [
    'Kenosis ANT', 'Kenosis ANT — C-STEP Training', 'Kenosis ELEPHANT',
    'Kenosis DOVE', 'Kenosis DOVE — For Requirements', 'Kenosis OX',
    'Kenosis LION', 'Kenosis MTC',
];

foreach ($kenosisTracks as $trackName) {
    $lesson = Lesson::where('name', $trackName)->first();
    if (! $lesson) continue;

    foreach ($servingMembers->shuffle()->take(rand(3, 14)) as $member) {
        $lesson->members()->attach($member->id, [
            'completed_at' => null,
            'completed_by' => null,
        ]);
    }
}
```

**Key insight:** The track names are type definitions (KEEP), but the student names per track were personal data (REPLACE with random selection). The `completed_at = null` enrollment pattern stays — it marks "enrolled, not completed."

## Step 3 — Scrub notification bodies and other string-interpolated names

```php
// BEFORE
'body' => 'John Smith has not attended any service in 4 weeks.',
'body' => 'Jane Doe advanced from connected to growing.',

// AFTER
'body' => fake()->name().' has not attended any service in 4 weeks.',
'body' => fake()->name().' advanced from connected to growing.',
```

Also check notification `data` JSON fields for real member IDs that might be identifiable — though if all members are now Faker-generated, IDs are arbitrary.

## Step 4 — Delete the source file

Check if the source data file is git-tracked:

```bash
git ls-files _temp/
```

If untracked (empty output), delete it directly — it contains real PII and shouldn't linger:

```bash
del "_temp\church_seed_data.md"   # Windows
rm _temp/church_seed_data.md       # Unix
```

If tracked, use `git rm` instead and verify `.gitignore` covers the `_temp/` directory going forward.

## Step 5 — Verify

### Run the seeder fresh

```bash
docker compose exec backend php artisan migrate:fresh --seed --force
```

### Verify no real names remain (tinker works for simple queries)

```bash
docker compose exec backend php artisan tinker --execute="echo \App\Models\Member::count(); \App\Models\Member::take(5)->get()->each(function(\$m) { echo \$m->name.PHP_EOL; });"
```

If you see Faker-style names (e.g., "Jerald Weissnat", "Mr. Reid Raynor"), the scrub is complete. If you see real-sounding church-specific names, something was missed.

### Verify enums/types are intact

```bash
docker compose exec backend php artisan tinker --execute="echo \App\Models\Member::distinct()->pluck('growth_stage')->implode(', '); echo \App\Models\Event::distinct()->pluck('type')->implode(', ');"
```

Expected: `new, connected, growing, serving, leader_ready` and `worship, cell_group, encounter, outreach` — all enum values present.

### Verify pivot enrollments

```bash
docker compose exec backend php artisan tinker --execute="echo \DB::table('lesson_member')->whereNull('completed_at')->count();"
```

Should be > 0 — training enrollments still created, just with random members instead of name-matched ones.

## Step 6 — Run Pint

```bash
docker compose exec backend ./vendor/bin/pint database/seeders/DemoSeeder.php
```

## Files touched (typical)

| File | Change |
|---|---|
| `DemoSeeder.php` | Replace hardcoded name arrays with Faker generators; convert name-based lookups to random selection |
| `_temp/church_seed_data.md` (or similar) | Delete — contains real PII |
| `BaseDataSeeder.php` | Usually untouched — reference data (lessons, funds, ministries) are types, not personal data |
| `DiscipleshipSeeder.php` | Usually untouched — operates on all members generically |

## Checklist

- [ ] All hardcoded real names replaced with `fake()->name()`
- [ ] Enum values preserved (A/IA/DC, LGM/OG/D, growth stages, statuses)
- [ ] Category lists preserved (expense categories, event types, giving types)
- [ ] Track/type definitions preserved (Kenosis track names, lesson names)
- [ ] Data counts preserved (16 groups, 55 feasible, 27 foundational — same shape)
- [ ] Array structure preserved (downstream code still works: `$lg['leader']`, `$fm['eng']`, etc.)
- [ ] Name-based `Member::where('name', ...)` lookups replaced with random selection
- [ ] Notification bodies scrubbed of real names
- [ ] Source file (`_temp/church_seed_data.md`) deleted or `git rm`'d
- [ ] Seeder runs clean (`migrate:fresh --seed`)
- [ ] No real names visible in spot-check query
- [ ] All enum values present in verification query
- [ ] Pivot enrollments still created (count > 0)
- [ ] Pint run on modified files
