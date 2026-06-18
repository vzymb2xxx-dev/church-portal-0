<?php

namespace Database\Seeders;

use App\Models\GrowthLog;
use App\Models\Group;
use App\Models\Member;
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
    }
}
