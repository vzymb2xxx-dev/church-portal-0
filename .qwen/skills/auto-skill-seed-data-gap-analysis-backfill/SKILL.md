---
name: seed-data-gap-analysis-backfill
description: Systematically find every empty display in a Laravel+React app by cross-referencing frontend pages against seeder output, then backfill all missing data using existing members as the source — one private method per table cluster, dates spread for time-series charts.
source: auto-skill
extracted_at: '2026-07-03T05:20:28.832Z'
---

# Seed Data Gap Analysis & Backfill

When a seeder creates members but nothing else, most pages render empty. The problem isn't writing seed data — it's finding every page that needs it. The approach: explore frontend pages and backend controllers in parallel to build a gap inventory, then backfill everything using the existing members as the source pool.

## When to apply

- Seeder creates members/groups but pages for events, giving, households, ministries, prayer requests, service assignments, notifications, etc. show empty
- Dashboard charts (monthly transitions, giving trends) have no data points
- A "detail modal" or "analytics" page exists but has no underlying records to show
- You want every display in the app to be functional for demo/development purposes

## Step 1 — Parallel gap inventory (the key insight)

Run two exploration passes simultaneously:

**Pass A — Frontend:** Read every page component. For each, record: which API endpoints it calls, what fields/data structures it expects, and what the display looks like with zero data (empty table? broken chart? missing dropdown?).

**Pass B — Backend + Seeders:** Read every controller to learn the exact response shape per endpoint. Read all seeders to learn what data currently exists. Diff the two: every endpoint that the frontend calls but the seeder doesn't populate is a gap.

The diff reveals gaps that aren't obvious from either side alone:
- Frontend may call an endpoint that the seeder doesn't populate (e.g., `GET /events` returns empty)
- A pivot table may exist in the schema but the seeder never attaches rows (e.g., `ministry_member`, `event_member`, `lesson_member`)
- A seeder file may exist but be **orphaned** — never called by DatabaseSeeder (common when a sub-seeder was written but never wired in)

### Common orphaned-seeder pattern

Grep for every seeder class name across the project:

```bash
grep -rn "SomeSeeder" database/seeders/ app/Http/Controllers/
```

If a seeder class is only referenced in its own file, it's orphaned. Either wire it into DatabaseSeeder or integrate its logic into DemoSeeder and delete it. An orphaned seeder is worse than a missing one — it creates the illusion that data is being seeded when it isn't.

## Step 2 — Check hardcoded name mismatches

Frontend pages often have hardcoded expected values (e.g., an AuxiliaryPage with `dbName: 'Media and Sound Team'`). If the seeder creates entities with different names (`'Media & Tech'`), the frontend won't match them and the display appears empty/unlinked.

**Procedure:**
1. Find hardcoded name arrays in the frontend (grep for `dbName`, `name:`, match-against patterns)
2. Compare against what BaseDataSeeder creates
3. If names don't match, update the seeder — the frontend's hardcoded names are the source of truth

## Step 3 — Organize backfill as private methods

Add private methods to DemoSeeder, one per table cluster. Call them all from `run()` after existing member creation. Each method receives the users it needs (admin, finance, pastor) as parameters — don't look them up inside each method.

```php
public function run(): void
{
    // ... existing member/group creation ...

    $admin = User::where('email', 'admin@church.local')->first();
    $finance = User::where('email', 'finance@church.local')->first();
    $pastor = User::where('email', 'pastor@church.local')->first();

    $this->seedDiscipleshipCompletions($admin);
    $this->seedGrowthLogs($admin);
    $events = $this->seedEvents($admin);
    $this->seedEventAttendance($events);
    $this->seedHouseholds();
    $this->seedMinistryAssignments();
    $this->seedGivingRecords($admin, $finance, $events);
    $this->seedFundTransactions($admin, $finance);
    $this->seedBudgets($admin, $finance);
    $this->seedServiceAssignments($admin, $events);
    $this->seedPrayerRequests($admin, $pastor, $leaderUser);
    $this->seedNotifications($admin, $leaderUser);
}
```

**Key principle:** Methods that create entities other methods depend on (e.g., `seedEvents`) return the created collection so callers can reference them (e.g., `seedGivingRecords` links giving to events, `seedServiceAssignments` assigns members to events).

## Step 4 — Use existing members as the source pool

Never create new members for secondary data. The existing members are the pool:

```php
$activeMembers = Member::whereIn('status', ['member', 'attendee'])->get();
$givingMembers = Member::where('status', 'member')->get();
$leaders = Member::where('church_role', 'Life Group Leader')->get();
```

For rosters/assignments, pick random subsets: `$activeMembers->random(min($rosterSize, $activeMembers->count()))`.

## Step 5 — Spread dates across 12 months for chart data

Dashboard charts group by month. If all records have today's date, the chart shows one bar. Spread dates:

```php
for ($month = 0; $month < 12; $month++) {
    $monthDate = Carbon::create(2025, 7, 1)->addMonths($month);
    // create N records this month with given_at = monthDate + random days
}
```

For growth logs (stage transition audit trail), create one log per stage transition per member, with timestamps spaced 5 weeks apart from a random base date:

```php
$stages = ['new', 'connected', 'growing', 'serving', 'leader_ready'];
$baseDate = Carbon::create(2025, 7, 1)->addDays(rand(0, 270));

for ($i = 0; $i <= $currentIdx; $i++) {
    $logDate = $baseDate->copy()->addWeeks($i * 5);
    if ($logDate->gt(now())) $logDate = now();  // don't create future dates
    // ...
}
```

**Guard against future dates:** `if ($date->gt(now())) $date = now();` — future-dated records can confuse the frontend and break date-range filters.

## Step 6 — Realistic distributions for giving/finance data

| Field | Distribution |
|---|---|
| type | 50% tithe, 25% offering, 10% pledge, 8% donation, 7% others |
| currency | 67% PHP, 8% each USD/EUR/GBP/SGD (or whatever the app supports) |
| status | 70% approved, 20% pending, 10% rejected (with rejection_reason) |
| amount | Varies by type: tithes 500-5000, offerings 200-2000, pledges 1000-10000 |

Approved records get `approved_by` + `approved_at` (1-3 days after `given_at`). Rejected records get `rejection_reason`.

## Step 7 — Verify with row counts + spot-checks

After seeding, verify counts across all tables in one tinker call:

```bash
docker compose exec backend php artisan tinker --execute="echo 'events: ' . \App\Models\Event::count() . PHP_EOL; echo 'giving: ' . \App\Models\GivingRecord::count() . PHP_EOL; ..."
```

**Tinker gotcha:** Model names like `Event` collide with Laravel's event facade in tinker. Use fully-qualified names: `\App\Models\Event::count()`.

Then spot-check distributions:
- Giving by status (should show ~70/20/10 split)
- Growth logs by month (should show 12+ months of data)
- Ministry names (should match frontend's hardcoded expected names exactly)

## Checklist

- [ ] Every frontend page's API endpoint has corresponding seed data
- [ ] No orphaned seeder files (grep for class names)
- [ ] Hardcoded frontend names matched in seeder (e.g., ministry `dbName` values)
- [ ] Pivot tables populated (event_member, ministry_member, lesson_member)
- [ ] Dates spread across 12+ months for chart data
- [ ] No future-dated records (guard with `->gt(now())`)
- [ ] Growth logs create a transition trail up to each member's current stage
- [ ] evangelism_date set on non-`new` members
- [ ] User-member link exists (admin/leader user has `member_id`) for member portal
- [ ] Notifications exist for users with unread items (bell badge shows)
- [ ] Row counts verified via tinker with FQN
