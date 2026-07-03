---
name: seeder-base-vs-demo-split
description: Split Laravel seeders into BaseDataSeeder (always runs, idempotent reference data) vs DemoSeeder (conditional demo/test data), and wire SettingsController reset/load flows to handle all tables including new modules.
source: auto-skill
extracted_at: '2026-07-01T12:00:00.000Z'
---

# Seeder Architecture: Base Data vs Demo Data Split

When a Laravel app has a "Load Demo Data" feature (typically triggered from a setup wizard or settings page), the original seeder often mixes system-critical data (users, settings, reference tables) with demo data (fake members, events, transactions). This causes two problems:

1. **Reset breaks the app** — "Reset Church" truncates all data but doesn't re-seed system users or settings, leaving the app in a broken state (no login possible, no settings).
2. **Base data can't load without demo** — `php artisan migrate` without `--seed` leaves the app with zero reference data (no discipleship lessons, no default ministries, no default funds), even though those are structural, not demo.

## When to apply

- App has a "Load Demo Data" button or setup wizard that seeds demo content
- App has a "Reset" function that truncates transactional tables
- Reference/structural data exists that should persist regardless of whether demo data is loaded (system users, settings keys, default ministries, default funds, lesson definitions)
- Adding new modules whose tables must be included in the reset truncation list

## Procedure

### 1. Create BaseDataSeeder

`backend/database/seeders/BaseDataSeeder.php` — seeds structural data that every install needs:

```php
class BaseDataSeeder extends Seeder
{
    use WithoutModelEvents; // imported as: use Illuminate\Database\Console\Seeds\WithoutModelEvents;

    public function run(): void
    {
        // System users — updateOrCreate by email for idempotency
        User::updateOrCreate(
            ['email' => 'admin@church.local'],
            ['name' => 'Admin', 'password' => 'password', 'role' => 'super_admin', 'is_active' => true],
        );
        // ... more users

        // Settings keys
        Setting::set('setup_completed', 'true');
        Setting::set('demo_data_loaded', 'false');
        Setting::set('church_name', 'Celebration Church');
        Setting::set('default_currency', 'PHP');

        // Reference data — firstOrCreate by natural key
        foreach ($lessons as $data) {
            Lesson::firstOrCreate(
                ['name' => $data['name'], 'track' => $data['track']],
                $data
            );
        }

        // Default ministries, funds, etc.
        Ministry::firstOrCreate(['name' => 'Worship Team'], [...]);
        Fund::firstOrCreate(['name' => 'General Fund'], [...]);
    }
}
```

**Key principle:** Every `create` must be `firstOrCreate` or `updateOrCreate` — BaseDataSeeder must be safe to re-run without duplicating data.

**CRITICAL — WithoutModelEvents namespace:** The correct import is `Illuminate\Database\Console\Seeds\WithoutModelEvents`. The path `Illuminate\Database\Seeder\WithoutModelEvents` does NOT exist and will throw `Trait not found` at seed time. Use the import statement at the top of the file, then `use WithoutModelEvents;` inside the class — do not use a fully-qualified inline `\Illuminate\...\WithoutModelEvents` trait.

### 2. Refactor DatabaseSeeder

```php
class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        $this->call(BaseDataSeeder::class);    // always
        $this->call(DemoSeeder::class);         // demo only
        Setting::set('demo_data_loaded', 'true');
    }
}
```

`php artisan migrate --seed` runs both (base + demo). `php artisan migrate` (without `--seed`) runs neither — but base data should also be available via the setup wizard or a separate artisan command.

### 3. Strip base data from DemoSeeder

Move all structural data (user accounts, settings, lesson definitions, default ministries) OUT of DemoSeeder. DemoSeeder should only create:
- Fake members, groups, households
- Events, attendance, giving records
- Growth logs, discipleship completion data
- Fund transactions, budgets, expenses, service assignments
- Church roles for demo leaders

If DemoSeeder previously called a sub-seeder that defined reference data (e.g. DiscipleshipSeeder that both defined lessons AND seeded completion data), split it: lesson definitions go to BaseDataSeeder, completion data stays in the sub-seeder called from DemoSeeder.

**CRITICAL — DemoSeeder must be idempotent:** DemoSeeder is NOT idempotent by default — it uses `create()` and `factory()`, not `firstOrCreate()`. If a seed run partially fails (e.g. unique constraint on a pivot table) and you re-run `migrate --seed`, the surviving orphaned rows will cause duplicate-key violations on the second run. Fix this by truncating all demo tables at the START of DemoSeeder's `run()` method, BEFORE any `create()` calls:

```php
public function run(): void
{
    // Clear existing demo data so re-runs are clean (base data untouched)
    $tables = [
        'notifications', 'service_assignments', 'expenses', 'budgets', 'fund_transactions',
        'giving_records', 'event_member', 'events', 'growth_logs',
        'lesson_member', 'ministry_member', 'members', 'households', 'groups',
    ];

    $driver = \DB::connection()->getDriverName();
    if ($driver === 'sqlite') {
        \DB::statement('PRAGMA foreign_keys = OFF');
    } else {
        \DB::statement('SET FOREIGN_KEY_CHECKS=0');
    }
    foreach ($tables as $table) {
        \DB::table($table)->truncate();
    }
    if ($driver === 'sqlite') {
        \DB::statement('PRAGMA foreign_keys = ON');
    } else {
        \DB::statement('SET FOREIGN_KEY_CHECKS=1');
    }

    // Now safe to create() / factory() without collision risk
    $admin = User::first();
    $groups = Group::factory()->createMany([...]);
    // ...
}
```

**Do NOT include base-data tables** (`users`, `settings`, `lessons`, `ministries`, `funds`) in DemoSeeder's truncate list — those are owned by BaseDataSeeder. The `users` table must survive so `$admin = User::first()` works.

### 4. Update SettingsController::resetChurch

The reset function must:
1. Truncate ALL transactional tables (including new modules)
2. Re-seed BaseDataSeeder
3. Set settings to setup mode

```php
public function resetChurch(Request $request): JsonResponse
{
    $connection = \Illuminate\Support\Facades\DB::connection();
    $dbDriver = $connection->getDriverName();

    if ($dbDriver === 'sqlite') {
        \Illuminate\Support\Facades\DB::statement('PRAGMA foreign_keys = OFF');
    } else {
        \Illuminate\Support\Facades\DB::statement('SET FOREIGN_KEY_CHECKS=0');
    }

    // ALL transactional tables — order doesn't matter with FK checks off
    $tables = [
        'notifications',
        'service_assignments',
        'expenses',
        'budgets',
        'fund_transactions',
        'funds',
        'giving_records',
        'event_member',
        'events',
        'growth_logs',
        'lesson_member',
        'lessons',
        'ministry_member',
        'ministries',
        'members',
        'households',
        'groups',
    ];

    foreach ($tables as $table) {
        \Illuminate\Support\Facades\DB::table($table)->truncate();
    }

    if ($dbDriver === 'sqlite') {
        \Illuminate\Support\Facades\DB::statement('PRAGMA foreign_keys = ON');
    } else {
        \Illuminate\Support\Facades\DB::statement('SET FOREIGN_KEY_CHECKS=1');
    }

    // Re-seed base data (users, settings, lessons, ministries, funds)
    \Illuminate\Support\Facades\Artisan::call('db:seed', ['--class' => 'BaseDataSeeder']);

    // Override settings for setup mode
    Setting::set('church_name', null);
    Setting::set('setup_completed', 'false');
    Setting::set('demo_data_loaded', 'false');
    Setting::set('default_currency', 'PHP');

    return response()->json([...]);
}
```

**Critical:** The `users` table is NOT in the truncate list — users persist through a reset. BaseDataSeeder's `updateOrCreate` will refresh them.

### 5. Update SettingsController::loadDemoData

```php
public function loadDemoData(Request $request): JsonResponse
{
    \Illuminate\Support\Facades\Artisan::call('db:seed', ['--class' => 'BaseDataSeeder']);
    \Illuminate\Support\Facades\Artisan::call('db:seed', ['--class' => 'DemoSeeder']);

    Setting::set('setup_completed', 'true');
    Setting::set('demo_data_loaded', 'true');
    Setting::set('church_name', 'Celebration Church');

    return $this->index();
}
```

Calling BaseDataSeeder first ensures reference data exists even if the DB was partially reset. Since BaseDataSeeder is idempotent, calling it twice (once in reset, once in loadDemoData) is safe.

### 6. When adding a new module: update the truncate list

Every new module's table(s) MUST be added to the `$tables` array in `resetChurch`. If you forget, old data from the new module will survive a reset and cause FK violations or stale data.

Pivot tables (e.g. `event_member`, `ministry_member`, `lesson_member`) must also be in the list — they have FKs to parent tables that are being truncated.

## What goes in BaseDataSeeder vs DemoSeeder

| BaseDataSeeder (always) | DemoSeeder (conditional) |
|---|---|
| System user accounts | Fake members (50-100+) |
| Settings keys (currency, church_name) | Groups with coordinators |
| Discipleship lesson definitions (20 lessons) | Events with attendance |
| Default ministries (4) | Growth logs (progression trails) |
| Default funds (3: General, Building, Missions) | Giving records |
| | Households |
| | Fund transactions |
| | Budgets + expenses |
| | Service assignments |
| | Lesson completion pivot data |
| | Church roles on leaders |

**Rule of thumb:** If it's the same for every church install and has no dependency on demo members, it goes in BaseDataSeeder. If it references a member/group/event that only exists in demo data, it goes in DemoSeeder.

## Pitfall: Forgetting to update truncate list

When adding module N+1, you must add its table(s) to `resetChurch`'s `$tables` array. Otherwise:
- Reset → old data from module N+1 survives
- Load Demo Data → DemoSeeder tries to create records with IDs that collide with surviving data
- Result: unique constraint violations or stale data mixed with fresh demo data

**Fix:** grep for the truncate list whenever adding a migration:

```bash
grep -n "truncate" backend/app/Http/Controllers/SettingsController.php
```

## Pitfall: DemoSeeder calling a sub-seeder that defines reference data

If DemoSeeder calls `DiscipleshipSeeder::class`, and DiscipleshipSeeder both defines lessons AND seeds completion data, the lesson definitions will only exist when demo data is loaded. After a reset (which truncates `lessons`), the lessons vanish and don't come back until BaseDataSeeder runs.

**Fix:** Move lesson definitions to BaseDataSeeder. Keep only completion pivot data in the sub-seeder.

## Checklist

- [ ] BaseDataSeeder created with all structural data (users, settings, reference tables)
- [ ] BaseDataSeeder uses correct import: `Illuminate\Database\Console\Seeds\WithoutModelEvents` (NOT `Illuminate\Database\Seeder\...`)
- [ ] BaseDataSeeder is idempotent (firstOrCreate / updateOrCreate everywhere)
- [ ] DatabaseSeeder calls BaseDataSeeder then DemoSeeder
- [ ] DemoSeeder stripped of all structural data (only creates demo entities)
- [ ] DemoSeeder truncates all demo tables at the START of run() for re-run safety
- [ ] DemoSeeder does NOT truncate base-data tables (users, settings, lessons, ministries, funds)
- [ ] Sub-seeders split: definitions → BaseDataSeeder, pivot/completion data → sub-seeder called from DemoSeeder
- [ ] SettingsController::resetChurch truncates ALL tables (including notifications) + re-seeds BaseDataSeeder
- [ ] SettingsController::loadDemoData calls BaseDataSeeder then DemoSeeder
- [ ] `users` table NOT in truncate list (persists through reset)
- [ ] New module tables added to BOTH truncate lists (resetChurch + DemoSeeder) when created
