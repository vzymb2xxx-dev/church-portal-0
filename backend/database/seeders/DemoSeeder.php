<?php

namespace Database\Seeders;

use App\Models\Budget;
use App\Models\Expense;
use App\Models\Event;
use App\Models\Fund;
use App\Models\FundTransaction;
use App\Models\GivingRecord;
use App\Models\Group;
use App\Models\GrowthLog;
use App\Models\Household;
use App\Models\Member;
use App\Models\Ministry;
use App\Models\Notification;
use App\Models\ServiceAssignment;
use App\Models\User;
use Illuminate\Database\Seeder;

class DemoSeeder extends Seeder
{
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

        $admin = User::first();

        // ── Groups ──
        $groups = Group::factory()->createMany([
            ['name' => 'Grace Fellowship',   'description' => 'Tuesday evening Bible study and prayer group'],
            ['name' => 'Hope Circle',        'description' => 'Women\'s fellowship and support group'],
            ['name' => 'Faith Builders',     'description' => 'Young adults growing in faith together'],
            ['name' => 'Light Seekers',      'description' => 'New believers orientation and mentoring'],
            ['name' => 'Joy Community',      'description' => 'Sunday morning fellowship and outreach'],
            ['name' => 'Mercy Group',        'description' => 'Community service and compassion ministry'],
            ['name' => 'Truth Walkers',      'description' => 'Men\'s accountability and discipleship'],
            ['name' => 'Peace Keepers',      'description' => 'Marriage and family enrichment group'],
        ]);

        // ── Members with deliberate distribution ──
        // Status: ~15 visitors, ~25 attendees, ~60 members
        // Growth: ~20 new, ~15 connected, ~30 growing, ~20 serving, ~15 leader_ready

        // Leader-ready members (coordinators)
        $leaders = Member::factory()->count(15)->create([
            'status' => 'member',
            'growth_stage' => 'leader_ready',
        ]);

        // Assign coordinators to groups
        foreach ($groups as $i => $group) {
            $group->update(['coordinator_id' => $leaders[$i]->id]);
        }

        // Serving members
        $serving = Member::factory()->count(20)->create([
            'status' => 'member',
            'growth_stage' => 'serving',
        ]);

        // Growing members
        $growing = Member::factory()->count(30)->create([
            'status' => 'member',
            'growth_stage' => 'growing',
        ]);

        // Connected attendees/members
        $connected = Member::factory()->count(8)->create([
            'status' => 'member',
            'growth_stage' => 'connected',
        ]);
        $connectedAttendees = Member::factory()->count(7)->create([
            'status' => 'attendee',
            'growth_stage' => 'connected',
        ]);

        // New attendees
        $newAttendees = Member::factory()->count(12)->create([
            'status' => 'attendee',
            'growth_stage' => 'new',
        ]);

        // New visitors
        $newVisitors = Member::factory()->count(20)->create([
            'status' => 'visitor',
            'growth_stage' => 'new',
        ]);

        // Connected visitors (a few who connected but haven't committed)
        $connectedVisitors = Member::factory()->count(3)->create([
            'status' => 'visitor',
            'growth_stage' => 'connected',
        ]);

        // ── Assign members to groups ──
        $allMembers = Member::all();
        foreach ($allMembers as $member) {
            if ($member->status === 'visitor') {
                if (fake()->boolean(20)) {
                    $member->update(['group_id' => $groups->random()->id]);
                }
                continue;
            }
            if (fake()->boolean(80)) {
                $member->update(['group_id' => $groups->random()->id]);
            }
        }

        foreach ($groups as $group) {
            Member::where('group_id', $group->id)
                ->where('id', '!=', $group->coordinator_id)
                ->update(['leader_id' => $group->coordinator_id]);
        }

        // ── Households ──
        $memberChunks = Member::where('status', '!=', 'visitor')->take(36)->get()->chunk(3);
        foreach ($memberChunks as $index => $chunk) {
            $parts = explode(' ', $chunk->first()->name, 2);
            $surname = $parts[1] ?? $parts[0];

            $household = Household::create([
                'name' => $surname.' Household',
                'address' => fake()->streetAddress(),
                'phone' => fake()->phoneNumber(),
                'notes' => $index % 4 === 0 ? 'Pastoral visit recommended this quarter.' : null,
            ]);

            Member::whereIn('id', $chunk->pluck('id'))->update(['household_id' => $household->id]);
        }

        // ── Growth logs ──
        $stages = ['new', 'connected', 'growing', 'serving', 'leader_ready'];
        $stageNotes = [
            'new' => null,
            'connected' => [
                'Started attending regularly',
                'Joined a small group',
                'Completed new believers class',
                'Made first connection at Sunday service',
            ],
            'growing' => [
                'Completed foundation class',
                'Attended retreat, deepened faith',
                'Began personal Bible study habit',
                'Finished discipleship course',
                'Started serving in children\'s ministry',
            ],
            'serving' => [
                'Volunteered for outreach event',
                'Stepped into worship team',
                'Leading youth group activities',
                'Organizing community food drive',
                'Mentoring new members',
            ],
            'leader_ready' => [
                'Completed leadership training',
                'Ready for leadership role',
                'Finished eldership candidacy program',
                'Demonstrated consistent servant leadership',
            ],
        ];

        $allMembers->each(function (Member $member) use ($stages, $stageNotes, $admin) {
            $currentStage = $member->growth_stage;
            $currentIndex = array_search($currentStage, $stages);

            if ($currentIndex === 0) {
                return;
            }

            $baseDate = $member->created_at->copy()->subMonths(fake()->numberBetween(6, 18));

            for ($i = 1; $i <= $currentIndex; $i++) {
                $logDate = $baseDate->copy()->addMonths($i * fake()->numberBetween(1, 3));

                GrowthLog::factory()->create([
                    'member_id' => $member->id,
                    'old_stage' => $stages[$i - 1],
                    'new_stage' => $stages[$i],
                    'notes' => fake()->optional(0.7)->randomElement($stageNotes[$stages[$i]]),
                    'changed_by' => $admin?->id,
                    'created_at' => $logDate,
                    'updated_at' => $logDate,
                ]);
            }
        });

        // ── Events, attendance, and giving ──
        $worshipEvents = collect(range(0, 5))->map(function (int $weeksAgo) use ($admin) {
            $date = now()->startOfWeek()->subWeeks($weeksAgo)->addDays(6);

            return Event::create([
                'name' => $weeksAgo === 0 ? 'Sunday Worship Celebration' : 'Sunday Worship '.$date->format('M j'),
                'date' => $date->toDateString(),
                'type' => 'worship',
                'notes' => 'Weekly worship gathering with attendance and giving records.',
                'created_by' => $admin?->id,
            ]);
        });

        $cellEvents = collect(range(0, 3))->map(function (int $weeksAgo) use ($admin) {
            $date = now()->startOfWeek()->subWeeks($weeksAgo)->addDays(2);

            return Event::create([
                'name' => 'Midweek Cell Groups '.$date->format('M j'),
                'date' => $date->toDateString(),
                'type' => 'cell_group',
                'notes' => 'Combined record for weekly cell group attendance.',
                'created_by' => $admin?->id,
            ]);
        });

        $encounter = Event::create([
            'name' => 'Encounter Weekend',
            'date' => now()->startOfWeek()->subWeeks(3)->addDays(5)->toDateString(),
            'type' => 'encounter',
            'notes' => 'Spiritual formation weekend for new and connected attendees.',
            'created_by' => $admin?->id,
        ]);

        $outreach = Event::create([
            'name' => 'Community Outreach',
            'date' => now()->startOfWeek()->subWeeks(2)->addDays(5)->toDateString(),
            'type' => 'outreach',
            'notes' => 'Neighborhood outreach with visitor follow-up.',
            'created_by' => $admin?->id,
        ]);

        $membersForAttendance = Member::whereIn('status', ['attendee', 'member'])->get();
        $generalFund = Fund::where('name', 'General Fund')->first();

        foreach ($worshipEvents as $index => $event) {
            $attendees = $membersForAttendance->shuffle()->take($index < 2 ? 72 : 58);
            $event->attendees()->syncWithoutDetaching($attendees->pluck('id')->all());

            foreach ($attendees->shuffle()->take(18) as $giver) {
                GivingRecord::create([
                    'member_id' => $giver->id,
                    'event_id' => $event->id,
                    'fund_id' => $generalFund?->id,
                    'type' => fake()->randomElement(['tithe', 'offering', 'donation']),
                    'amount' => fake()->randomFloat(2, 100, 2500),
                    'currency_iso' => 'PHP',
                    'given_at' => $event->date->toDateString(),
                    'notes' => fake()->optional(0.25)->sentence(),
                    'recorded_by' => $admin?->id,
                ]);
            }
        }

        foreach ($cellEvents as $event) {
            $groups->each(function (Group $group) use ($event) {
                $attendees = $group->members()
                    ->whereIn('status', ['attendee', 'member'])
                    ->get()
                    ->shuffle()
                    ->take(8);

                $event->attendees()->syncWithoutDetaching($attendees->pluck('id')->all());
            });
        }

        $encounter->attendees()->syncWithoutDetaching(
            Member::whereIn('growth_stage', ['new', 'connected', 'growing'])->take(28)->pluck('id')->all()
        );

        $outreach->attendees()->syncWithoutDetaching(
            Member::where('status', 'visitor')->take(8)->pluck('id')
                ->merge(Member::whereIn('growth_stage', ['serving', 'leader_ready'])->take(18)->pluck('id'))
                ->all()
        );

        // ── Ministry members (rosters) ──
        $ministries = Ministry::all();
        $servingMembers = Member::whereIn('growth_stage', ['serving', 'leader_ready'])->get();

        foreach ($ministries as $ministry) {
            $assigned = $servingMembers->shuffle()->take(rand(3, 6));
            $leader = $assigned->first();
            foreach ($assigned as $m) {
                $role = $m->id === $leader?->id ? 'leader' : fake()->randomElement(['assistant', 'member']);
                $ministry->members()->attach($m->id, ['role' => $role]);
            }
        }

        // ── Fund transactions ──
        $buildingFund = Fund::where('name', 'Building Fund')->first();
        $missionsFund = Fund::where('name', 'Missions Fund')->first();

        // Contributions to Building Fund
        foreach (range(1, 8) as $i) {
            FundTransaction::create([
                'fund_id' => $buildingFund?->id,
                'type' => 'contribution',
                'amount' => fake()->randomFloat(2, 1000, 25000),
                'currency_iso' => 'PHP',
                'transaction_date' => now()->subDays(fake()->numberBetween(1, 180)),
                'member_id' => fake()->boolean(60) ? $servingMembers->random()->id : null,
                'description' => fake()->optional(0.5)->sentence(),
                'recorded_by' => $admin?->id,
            ]);
        }

        // A withdrawal from Building Fund (contractor payment)
        FundTransaction::create([
            'fund_id' => $buildingFund?->id,
            'type' => 'withdrawal',
            'amount' => 75000,
            'currency_iso' => 'PHP',
            'transaction_date' => now()->subDays(45),
            'description' => 'Roof repair payment to ABC Construction.',
            'recorded_by' => $admin?->id,
        ]);

        // Contributions to Missions Fund
        foreach (range(1, 5) as $i) {
            FundTransaction::create([
                'fund_id' => $missionsFund?->id,
                'type' => 'contribution',
                'amount' => fake()->randomFloat(2, 500, 15000),
                'currency_iso' => 'PHP',
                'transaction_date' => now()->subDays(fake()->numberBetween(1, 120)),
                'member_id' => fake()->boolean(40) ? $servingMembers->random()->id : null,
                'description' => fake()->optional(0.5)->sentence(),
                'recorded_by' => $admin?->id,
            ]);
        }

        // ── Budgets and expenses ──
        $budget = Budget::create([
            'name' => '2026 Annual Budget',
            'department' => 'Operations',
            'period' => '2026',
            'allocated_amount' => 500000,
            'currency_iso' => 'PHP',
            'notes' => 'Annual operating budget covering all church departments.',
            'created_by' => $admin?->id,
        ]);

        $expenseCategories = ['Utilities', 'Rent', 'Supplies', 'Salaries', 'Maintenance', 'Outreach'];

        foreach (range(1, 10) as $i) {
            Expense::create([
                'budget_id' => $budget->id,
                'description' => fake()->randomElement([
                    'Monthly electricity bill',
                    'Water utility payment',
                    'Office supplies purchase',
                    'Sound system maintenance',
                    'Children\'s ministry materials',
                    'Community outreach supplies',
                    'Worship team equipment',
                ]),
                'amount' => fake()->randomFloat(2, 500, 15000),
                'currency_iso' => 'PHP',
                'expense_date' => now()->subDays(fake()->numberBetween(1, 150)),
                'category' => fake()->randomElement($expenseCategories),
                'notes' => fake()->optional(0.3)->sentence(),
                'recorded_by' => $admin?->id,
            ]);
        }

        // ── Service assignments (volunteer scheduling) ──
        // Assign members to the most recent worship service and cell events
        $recentEvents = $worshipEvents->take(2)->merge($cellEvents->take(2));

        foreach ($recentEvents as $event) {
            $assignees = $servingMembers->shuffle()->take(6);
            $ministryRoles = ['leader', 'assistant', 'member'];

            foreach ($assignees as $i => $member) {
                $ministry = $ministries->random();
                ServiceAssignment::create([
                    'event_id' => $event->id,
                    'ministry_id' => $ministry->id,
                    'member_id' => $member->id,
                    'role' => $i === 0 ? 'leader' : fake()->randomElement($ministryRoles),
                    'status' => fake()->randomElement(['assigned', 'confirmed', 'confirmed']),
                    'notes' => fake()->optional(0.3)->sentence(),
                    'created_by' => $admin?->id,
                ]);
            }
        }

        // ── Discipleship lesson completion data + church roles ──
        $this->call(DiscipleshipSeeder::class);

        // ── Link leader user to a member record for member portal ──
        $leaderUser = User::where('email', 'leader@church.local')->first();
        if ($leaderUser && $leaders->isNotEmpty()) {
            $leaderUser->update(['member_id' => $leaders->first()->id]);
        }

        // ── Demo notifications ──
        Notification::create([
            'user_id' => $admin->id,
            'type' => 'giving_pending',
            'title' => 'Giving record pending approval',
            'body' => 'Cell Leader submitted a tithe of PHP 500.00.',
            'data' => ['giving_record_id' => 1],
        ]);

        Notification::create([
            'user_id' => $admin->id,
            'type' => 'care_gap',
            'title' => 'Member absent 4+ weeks',
            'body' => 'John Smith has not attended any service in 4 weeks.',
        ]);

        Notification::create([
            'user_id' => $admin->id,
            'type' => 'growth_changed',
            'title' => 'Growth stage transition',
            'body' => 'Jane Doe advanced from connected to growing.',
        ]);

        if ($leaderUser) {
            Notification::create([
                'user_id' => $leaderUser->id,
                'type' => 'giving_approved',
                'title' => 'Giving record approved',
                'body' => 'Your tithe of PHP 1,200.00 has been approved.',
                'data' => ['giving_record_id' => 1],
            ]);
        }
    }
}
