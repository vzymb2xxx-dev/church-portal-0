<?php

namespace Database\Seeders;

use App\Models\Event;
use App\Models\GivingRecord;
use App\Models\Group;
use App\Models\GrowthLog;
use App\Models\Household;
use App\Models\Member;
use App\Models\Ministry;
use App\Models\User;
use Illuminate\Database\Seeder;

class DemoSeeder extends Seeder
{
    public function run(): void
    {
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
            // Visitors unlikely to be in a group
            if ($member->status === 'visitor') {
                if (fake()->boolean(20)) {
                    $member->update(['group_id' => $groups->random()->id]);
                }

                continue;
            }
            // Most attendees and members belong to a group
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
        // Each non-"new" member should have at least one growth log
        // showing their progression path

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

            // No logs for members still at "new"
            if ($currentIndex === 0) {
                return;
            }

            // Create a progression log trail: new → connected → ... → currentStage
            // with realistic timestamps spread over months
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

        foreach ($worshipEvents as $index => $event) {
            $attendees = $membersForAttendance->shuffle()->take($index < 2 ? 72 : 58);
            $event->attendees()->syncWithoutDetaching($attendees->pluck('id')->all());

            foreach ($attendees->shuffle()->take(18) as $giver) {
                GivingRecord::create([
                    'member_id' => $giver->id,
                    'event_id' => $event->id,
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

        // ── Ministries ──
        $ministries = [
            ['name' => 'Worship Team',     'description' => 'Sunday worship music and vocals'],
            ['name' => 'Media & Tech',     'description' => 'Sound, projection, and livestream'],
            ['name' => 'Ushering',         'description' => 'Welcome, seating, and offering collection'],
            ['name' => 'Children\'s Church', 'description' => 'Kids ministry during Sunday service'],
        ];

        $servingMembers = Member::whereIn('growth_stage', ['serving', 'leader_ready'])->get();

        foreach ($ministries as $data) {
            $ministry = Ministry::create($data);
            $assigned = $servingMembers->shuffle()->take(rand(3, 6));
            $leader = $assigned->first();
            foreach ($assigned as $m) {
                $role = $m->id === $leader?->id ? 'leader' : fake()->randomElement(['assistant', 'member']);
                $ministry->members()->attach($m->id, ['role' => $role]);
            }
        }
    }
}
