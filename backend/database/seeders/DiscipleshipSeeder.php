<?php

namespace Database\Seeders;

use App\Models\Lesson;
use App\Models\Member;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Seeds discipleship lesson completion data and church roles for demo members.
 * Lesson definitions live in BaseDataSeeder — this only creates pivot data.
 */
class DiscipleshipSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::first();

        $followUpLessons = Lesson::where('track', 'follow_up')->orderBy('sort_order')->get();
        $nljLessons = Lesson::where('track', 'nlj')->orderBy('sort_order')->get();
        $milestones = Lesson::where('track', 'milestone')->orderBy('sort_order')->get();

        $allMembers = Member::all();

        foreach ($allMembers as $member) {
            $completed = [];

            $stageProgress = match ($member->growth_stage) {
                'new'           => ['fu' => 0, 'nlj' => 0, 'milestones' => 0],
                'connected'     => ['fu' => rand(2, 3), 'nlj' => 0, 'milestones' => 0],
                'growing'       => ['fu' => rand(5, 6), 'nlj' => rand(1, 2), 'milestones' => 1],
                'serving'       => ['fu' => 8, 'nlj' => rand(3, 5), 'milestones' => 2],
                'leader_ready'  => ['fu' => 8, 'nlj' => 8, 'milestones' => 4],
            };

            if ($member->growth_stage !== 'new') {
                $member->update([
                    'evangelism_date' => $member->created_at->copy()->subMonths(rand(1, 6)),
                ]);
            }

            for ($i = 0; $i < $stageProgress['fu']; $i++) {
                $completed[] = $followUpLessons[$i]->id;
            }

            for ($i = 0; $i < $stageProgress['nlj']; $i++) {
                $completed[] = $nljLessons[$i]->id;
            }

            for ($i = 0; $i < $stageProgress['milestones']; $i++) {
                $completed[] = $milestones[$i]->id;
            }

            foreach ($completed as $index => $lessonId) {
                $lesson = Lesson::find($lessonId);
                $date = $member->created_at->copy()->addWeeks($index + 1);

                $lesson->members()->attach($member->id, [
                    'completed_at' => $date,
                    'completed_by' => $admin?->id,
                ]);
            }
        }

        // ── Church roles for leaders (org structure) ──
        $leaders = Member::where('growth_stage', 'leader_ready')->get();
        $orgRoles = [
            'District Coordinator',
            'Administrative Chairman',
            'Auxiliary Chairman',
            'Presbytery Chairman',
            'BOT Secretary',
            'Discipleship Process Coordinator',
            'Leadership Development Coordinator',
            'Finance Department Head',
            'Treasurer',
            'Auditor',
            'Men\'s Org Coordinator',
            'Women\'s Org Coordinator',
            'Youth Org Coordinator',
            'Children\'s Org Coordinator',
            'Small Groups Coordinator',
        ];

        foreach ($leaders->take(count($orgRoles)) as $index => $leader) {
            $leader->update(['church_role' => $orgRoles[$index]]);
        }
    }
}
