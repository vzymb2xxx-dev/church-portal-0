<?php

namespace Database\Seeders;

use App\Models\Budget;
use App\Models\Event;
use App\Models\Expense;
use App\Models\Fund;
use App\Models\FundTransaction;
use App\Models\GivingRecord;
use App\Models\Group;
use App\Models\GrowthLog;
use App\Models\Household;
use App\Models\Lesson;
use App\Models\Member;
use App\Models\Ministry;
use App\Models\Notification;
use App\Models\PrayerRequest;
use App\Models\ServiceAssignment;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;

class DemoSeeder extends Seeder
{
    public function run(): void
    {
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

        // ── Real church life data (July 2026 monitoring report) ──
        // The source document has 3 INDEPENDENT columns:
        //   Col 0: 16 Life Group Leaders (one per LG)
        //   Col 1: PLGL list A  (rows 1–40, sequential — NOT paired with Col 0)
        //   Col 2: PLGL list B  (rows 1–16, sequential — NOT paired with Col 0)
        // There is NO row-level pairing between columns.

        // ── 16 Life Group Leaders (Col 0) ──
        $lgLeaders = [
            'Ps. Merlin', 'Ps. Ann', 'Ailene Tumobo', 'Mhell Serdena',
            'Eze Manguerra', 'Ralph Bucao', 'Jericho Recacho', 'Tita Helen Castaneda',
            'Tita Beth Prado', 'Ps. Fernz', 'Queen Narvaez', 'Deborah Mejilla',
            'Jed Divina', 'Jenilyn Magadia', 'Hope Dumasig', 'AJ David',
        ];

        // ── PLGL Column A (rows 1–40) ──
        $plglsA = [
            'John Cubol', 'Nicole Nierva', 'Angelica Tolete', 'Keisha Calasicas',
            'Alon Bantatua', 'Kayle Calasicas', 'Arnold Bantatua', 'Renzo Dela Cruz',
            'Jet Baretto', 'Claire Jose', 'Lance Padua', 'Leira Caparas',
            'Adrianne Rogador', 'Linie Tumobo', 'Alex Tumobo', 'Maricel Odero',
            'Jun Odero', 'Jean Villanueva', 'Gelo Pineda', 'Rose Celestial',
            'Julie Larino', 'Jocelyn Legaspi', 'Jocelyn Mendoza', 'Marites Sayson',
            'Paw Celestial', 'Tess Distrajo', 'Mhei Campana', 'Andrei Angeles',
            'Lil John', 'Claire Fernandez', 'Rhiona', 'Jenece Gutaba',
            'Ellis Lico', 'Francine Valdez', 'Charlotte Odero', 'Kevin Strong',
            'Ps. Joel Valdez Sr.', 'Joel Valdez Jr.', 'Jerome Luna', 'Junee Ballano',
        ];

        // ── PLGL Column B (rows 1–16) ──
        $plglsB = [
            'Tito Meng', 'Kristian Tillar', 'Kristian Aaron', 'Marco',
            'Henrich', 'Arman', 'Patrick', 'Keanna Nicole',
            'Kristen', 'Ma. Angela', 'Mishael', 'Joy',
            'Princess', 'Jonalyn',
            // rows 15–16 are blank in source document
        ];

        // Feasible members (55 unique — 2 duplicates with Functional list removed)
        $feasibleMembers = [
            ['name' => 'Yuan', 'eng' => 'IA'], ['name' => 'Carlo', 'eng' => 'A'],
            ['name' => 'Balin', 'eng' => 'A'], ['name' => 'Kim', 'eng' => 'IA'],
            ['name' => 'Denella', 'eng' => 'IA'], ['name' => 'Bryan', 'eng' => 'A'],
            ['name' => 'Thet Aquino', 'eng' => 'A'], ['name' => 'Rose Sorra', 'eng' => 'A'],
            ['name' => 'Josephine Sorra', 'eng' => 'A'], ['name' => 'Junjel', 'eng' => 'A'],
            ['name' => 'Juliana', 'eng' => 'IA'], ['name' => 'Ackysha', 'eng' => 'IA'],
            ['name' => 'Mark', 'eng' => 'IA'], ['name' => 'Leoj', 'eng' => 'IA'],
            ['name' => 'Julius', 'eng' => 'A'], ['name' => 'Cherrylyn Rogador', 'eng' => 'A'],
            ['name' => 'Shiela Rogador', 'eng' => 'A'], ['name' => 'Jenelle Herrera', 'eng' => 'IA'],
            ['name' => 'Jessa Herrea', 'eng' => 'A'], ['name' => 'Rochelle', 'eng' => 'A'],
            ['name' => 'Joy', 'eng' => 'A'], ['name' => 'Aira', 'eng' => 'A'],
            ['name' => 'Sofia Campaban', 'eng' => 'A'], ['name' => 'Patricia Desiderio', 'eng' => 'A'],
            ['name' => 'Annabelle Alvarez', 'eng' => 'A'], ['name' => 'Jansky', 'eng' => 'IA'],
            ['name' => 'Emelyn Mendiogaren', 'eng' => 'A'], ['name' => 'Eliana Palmado', 'eng' => 'IA'],
            ['name' => 'Rose Palmado', 'eng' => 'IA'], ['name' => 'Jeros Magno', 'eng' => 'IA'],
            ['name' => 'John Ley Adattu', 'eng' => 'IA'], ['name' => 'Aya Mendoza', 'eng' => 'A'],
            ['name' => 'Dijay Nipas', 'eng' => 'A'], ['name' => 'Paolo Palisoc', 'eng' => 'IA'],
            ['name' => 'John Rey', 'eng' => 'IA'], ['name' => 'Lanny Agustin', 'eng' => 'IA'],
            ['name' => 'Antonio Agustin', 'eng' => 'IA'], ['name' => 'Chelsea', 'eng' => 'A'],
            ['name' => 'Roger', 'eng' => 'A'], ['name' => 'John Michael', 'eng' => 'A'],
            ['name' => 'Lorna', 'eng' => 'A'], ['name' => 'Belnoa', 'eng' => 'IA'],
            ['name' => 'Rhaize', 'eng' => 'IA'], ['name' => 'Rhyza Joy', 'eng' => 'IA'],
            ['name' => 'Rheane', 'eng' => 'IA'], ['name' => 'Mylene', 'eng' => 'A'],
            ['name' => 'Alvin', 'eng' => 'A'], ['name' => 'Erica', 'eng' => 'A'],
            ['name' => 'Bryan', 'eng' => 'IA'], ['name' => 'Ma. Linda', 'eng' => 'A'],
            ['name' => 'Kyle', 'eng' => 'IA'], ['name' => 'Almer', 'eng' => 'IA'],
            ['name' => 'Tricia', 'eng' => 'DC'], ['name' => 'Jennlyn', 'eng' => 'DC'],
            ['name' => 'Mae Joan', 'eng' => 'DC'],
        ];

        // Foundational members (27)
        $foundationalMembers = [
            ['name' => 'Yasmene Tano', 'fu' => 'LGM'], ['name' => 'Yvone Tano', 'fu' => 'LGM'],
            ['name' => 'Rhia Egos', 'fu' => 'LGM'], ['name' => 'Lian Batralo', 'fu' => 'LGM'],
            ['name' => 'Christine Albania', 'fu' => ''], ['name' => 'Kianna Celestino', 'fu' => ''],
            ['name' => 'Jhenz', 'fu' => ''], ['name' => 'Che', 'fu' => ''],
            ['name' => 'Whelma', 'fu' => ''], ['name' => 'Bryce', 'fu' => 'LGM'],
            ['name' => 'Roilan', 'fu' => 'LGM'], ['name' => 'Rayven', 'fu' => 'LGM'],
            ['name' => 'Rhyle', 'fu' => 'LGM'], ['name' => 'Nicole R.', 'fu' => 'LGM'],
            ['name' => 'Jerome Atienza', 'fu' => 'OG'], ['name' => 'Jan Magnum', 'fu' => 'OG'],
            ['name' => 'Alice', 'fu' => 'OG'], ['name' => 'Kristel', 'fu' => 'OG'],
            ['name' => 'Irish', 'fu' => 'OG'], ['name' => 'Dany', 'fu' => 'OG'],
            ['name' => 'Mean', 'fu' => 'OG'], ['name' => 'Cheche', 'fu' => 'D'],
            ['name' => 'Jheanne', 'fu' => 'D'], ['name' => 'Jave Collera', 'fu' => 'OG'],
            ['name' => 'Judy Briones', 'fu' => 'OG'], ['name' => 'Lucila Cagoco', 'fu' => 'OG'],
            ['name' => 'Micah Calugas', 'fu' => 'OG'],
        ];

        // ── Create 16 Life Groups (named after their leader) ──
        $groups = collect();
        foreach ($lgLeaders as $i => $leaderName) {
            $group = Group::create([
                'name' => 'LG '.($i + 1).' — '.$leaderName,
                'description' => 'Life Group',
            ]);
            $groups->push($group);
        }

        // ── Create 16 LG Leaders — each belongs to their own group ──
        $leaders = collect();
        foreach ($lgLeaders as $i => $leaderName) {
            $member = Member::create([
                'name' => $leaderName,
                'phone' => fake()->numerify('09#########'),
                'email' => fake()->optional(0.5)->email(),
                'status' => 'member',
                'growth_stage' => 'leader_ready',
                'church_role' => 'Life Group Leader',
                'group_id' => $groups[$i]->id,
                'notes' => 'Functional | Leader',
            ]);
            $leaders->push($member);
            $groups[$i]->update(['coordinator_id' => $member->id]);
        }

        // ── Create all PLGLs — independent list, no group/leader assignment ──
        // Source document columns 1 and 2 are sequential lists, not paired with Col 0.
        $allPlgls = array_merge($plglsA, $plglsB);
        foreach ($allPlgls as $plglName) {
            Member::create([
                'name' => $plglName,
                'phone' => fake()->numerify('09#########'),
                'email' => fake()->optional(0.5)->email(),
                'status' => 'member',
                'growth_stage' => 'serving',
                'church_role' => 'Potential Leader',
                // No group_id, no leader_id — not assigned per source document
                'notes' => 'Functional | Potential Leader',
            ]);
        }

        // ── Feasible members (55) — no group assignment ──
        // Engagement enum: A=Active, IA=Inactive, DC=Did Not Continue
        $engMap = [
            'A' => ['attendee', 'growing',   'Active'],
            'IA' => ['attendee', 'connected', 'Inactive'],
            'DC' => ['visitor',  'new',       'Did Not Continue'],
        ];
        foreach ($feasibleMembers as $fm) {
            [$status, $stage, $label] = $engMap[$fm['eng']];
            Member::create([
                'name' => $fm['name'],
                'phone' => fake()->numerify('09#########'),
                'email' => fake()->optional(0.3)->email(),
                'status' => $status,
                'growth_stage' => $stage,
                'notes' => 'Feasible | '.$label,
            ]);
        }

        // ── Foundational members (27) — LGM-tagged get group assignment ──
        // Follow-up enum: LGM, OG, D, ''(none)
        $lgmCounter = 0;
        foreach ($foundationalMembers as $fm) {
            $isLgm = $fm['fu'] === 'LGM';
            $fuLabel = match ($fm['fu']) {
                'LGM' => 'LG Member',
                'OG' => 'On-going Follow-up',
                'D' => 'Done Follow-up',
                '' => 'Under Follow-up',
            };

            $data = [
                'name' => $fm['name'],
                'phone' => fake()->numerify('09#########'),
                'email' => fake()->optional(0.2)->email(),
                'status' => $isLgm ? 'attendee' : 'visitor',
                'growth_stage' => 'new',
                'notes' => 'Foundational | '.$fuLabel,
            ];

            if ($isLgm) {
                $gi = $lgmCounter % 16;
                $data['group_id'] = $groups[$gi]->id;
                $data['leader_id'] = $leaders[$gi]->id;
                $lgmCounter++;
            }

            Member::create($data);
        }

        // ── Kenosis Leadership Training enrollments ──
        // Names below MUST match the member records created above exactly.
        // Source doc uses abbreviations/nicknames — resolved to full stored names here.
        // Additional Kenosis-only members (not in the main monitoring lists) are
        // created below before the $kenosisMap block.

        // Kenosis-only members: appear in training roster but not in the 154-member network
        $kenosisOnly = [
            ['name' => 'Brian Caparas',   'notes' => 'Kenosis ANT student'],
            ['name' => 'Val Lico',             'notes' => 'Kenosis ANT student'],
            ['name' => 'Frank',           'notes' => 'Kenosis ANT student'],
            ['name' => 'Renzo Dela Cruz',           'notes' => 'Kenosis ELEPHANT/DOVE student'],   // "Renzo Dela Cruz" in source
            ['name' => 'Michael Bernardo', 'notes' => 'Kenosis ELEPHANT student'],
            ['name' => 'Mariah Kelsoe',   'notes' => 'Kenosis ELEPHANT student'],
            ['name' => 'Pauline Celestial', 'notes' => 'Kenosis DOVE student'],
            ['name' => 'Bernaldo Odero',  'notes' => 'Kenosis DOVE student'],
            ['name' => 'Tita Pen',        'notes' => 'Kenosis DOVE student'],
        ];
        foreach ($kenosisOnly as $ko) {
            Member::firstOrCreate(['name' => $ko['name']], [
                'phone' => fake()->numerify('09#########'),
                'status' => 'member',
                'growth_stage' => 'serving',
                'church_role' => 'Potential Leader',
                'notes' => $ko['notes'],
            ]);
        }

        $kenosisMap = [
            // ANT track: Rhiona, Brian Caparas, Val Lico, Frank, Jerome Luna, Charlotte Odero, Tito Meng
            'Kenosis ANT' => [
                'Rhiona', 'Brian Caparas', 'Val Lico', 'Frank',
                'Jerome Luna', 'Charlotte Odero', 'Tito Meng',
            ],
            // ANT — C-STEP Training: Francine Valdez, Mhei Campana, Sofia Campaban, Claire Jose
            // (source: CLARISSE JOSE → closest match is Claire Jose in our DB)
            'Kenosis ANT — C-STEP Training' => [
                'Francine Valdez', 'Mhei Campana', 'Sofia Campaban', 'Claire Jose',
            ],
            // ELEPHANT: Alex Tumobo, Renzo Dela Cruz, Michael Bernardo, Jenece Gutaba, Maricel Odero, Mariah Kelsoe
            'Kenosis ELEPHANT' => [
                'Alex Tumobo', 'Renzo Dela Cruz', 'Michael Bernardo',
                'Jenece Gutaba', 'Maricel Odero', 'Mariah Kelsoe',
            ],
            // DOVE: Arnold Bantatua, Pauline Celestial, Angelica Tolete, Kayle Calasicas,
            //       Bernaldo Odero, Tita Pen, Kevin Strong, John Cubol, Renzo Dela Cruz, Lil John,
            //       Thet Aquino, Rose Sorra
            'Kenosis DOVE' => [
                'Arnold Bantatua', 'Pauline Celestial', 'Angelica Tolete', 'Kayle Calasicas',
                'Bernaldo Odero', 'Tita Pen', 'Kevin Strong', 'John Cubol',
                'Renzo Dela Cruz', 'Lil John', 'Thet Aquino', 'Rose Sorra',
                'Tess Distrajo', 'Julie Larino', 'Claire Jose',
                'Adrianne Rogador', 'Jed Divina', 'Leira Caparas',
            ],
            // DOVE — For Requirements (subset)
            'Kenosis DOVE — For Requirements' => [
                'Tess Distrajo', 'Julie Larino', 'Claire Jose',
                'Adrianne Rogador', 'Jed Divina', 'Leira Caparas',
            ],
            // MTC: Deborah Mejilla (DEB), Ailene Tumobo, Linie Tumobo, Aya Mendoza, Queen Narvaez,
            //      Jenilyn Magadia, AJ David, Jericho Recacho (PAS JEC), Ralph Bucao (PAS RALPH),
            //      Eze Manguerra (PAS EZE), Ps. Merlin, Ps. Ann, Tita Helen Castaneda, Tita Beth Prado, Mhell Serdena
            'Kenosis MTC' => [
                'Deborah Mejilla', 'Ailene Tumobo', 'Linie Tumobo', 'Aya Mendoza',
                'Queen Narvaez', 'Jenilyn Magadia', 'AJ David',
                'Jericho Recacho', 'Ralph Bucao', 'Eze Manguerra',
                'Ps. Merlin', 'Ps. Ann', 'Tita Helen Castaneda',
                'Tita Beth Prado', 'Mhell Serdena',
            ],
        ];

        foreach ($kenosisMap as $lessonName => $studentNames) {
            $lesson = Lesson::where('name', $lessonName)->first();
            if (! $lesson) {
                continue;
            }

            foreach ($studentNames as $studentName) {
                $member = Member::where('name', $studentName)->first();
                if (! $member) {
                    continue;
                }

                // syncWithoutDetaching avoids duplicate-key errors on re-seed
                $lesson->members()->syncWithoutDetaching([
                    $member->id => ['completed_at' => null, 'completed_by' => null],
                ]);
            }
        }

        // ── Link leader user to a member record for member portal ──
        $leaderUser = User::where('email', 'leader@church.local')->first();
        if ($leaderUser && $leaders->isNotEmpty()) {
            $leaderUser->update(['member_id' => $leaders->first()->id]);
        }

        // ── Build 4-level discipleship hierarchy (leader_id chains) ──
        $this->seedHierarchy($leaders);

        // ── Populate all secondary displays using the members above ──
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

    // ── 4-level discipleship hierarchy: LG Leader → PLGL → member → member ──
    private function seedHierarchy(Collection $leaders): void
    {
        // Clear all existing leader_id (LG leaders stay null as roots)
        Member::query()->update(['leader_id' => null]);

        $leaderIds = $leaders->pluck('id')->toArray();

        // Level 1: assign PLGLs as disciples to LG leaders (3-12 each)
        $plgls = Member::where('church_role', 'Potential Leader')
            ->whereNotIn('id', $leaderIds)
            ->get();
        $this->assignDisciples($leaderIds, $plgls, 3, 12);

        // Level 2: assign feasible members to level-1 PLGLs (3-12 each)
        $level1Ids = $plgls->pluck('id')->toArray();
        $feasible = Member::where('notes', 'like', 'Feasible%')
            ->whereNull('leader_id')
            ->get();
        $this->assignDisciples($level1Ids, $feasible, 3, 12);

        // Level 3: assign foundational members to level-2 disciples (3-12 each)
        $level2Ids = $feasible->pluck('id')->toArray();
        $foundational = Member::where('notes', 'like', 'Foundational%')
            ->whereNull('leader_id')
            ->get();
        $this->assignDisciples($level2Ids, $foundational, 3, 12);

        // Remaining unassigned → distribute to any level-2 or level-3 member
        $allAssignedIds = array_merge($leaderIds, $level1Ids, $level2Ids);
        $remaining = Member::whereNull('leader_id')
            ->whereNotIn('id', $allAssignedIds)
            ->get();
        $anyMentorIds = Member::whereIn('id', array_merge($level2Ids, $feasible->pluck('id')->toArray()))
            ->whereNotNull('leader_id')
            ->pluck('id')
            ->toArray();
        $this->assignDisciples($anyMentorIds, $remaining, 1, 5);
    }

    private function assignDisciples(array $mentorIds, Collection $disciples, int $min, int $max): void
    {
        if (empty($mentorIds) || $disciples->isEmpty()) {
            return;
        }

        $shuffled = $disciples->shuffle();
        $perMentor = max($min, min($max, (int) ceil($shuffled->count() / count($mentorIds))));
        $idx = 0;

        foreach ($mentorIds as $mentorId) {
            $batch = $shuffled->slice($idx, $perMentor);
            foreach ($batch as $member) {
                $member->update(['leader_id' => $mentorId]);
            }
            $idx += $perMentor;
        }
    }

    // ── Discipleship lesson completions + evangelism dates ──
    private function seedDiscipleshipCompletions(?User $admin): void
    {
        $followUp = Lesson::where('track', 'follow_up')->orderBy('sort_order')->get();
        $nlj = Lesson::where('track', 'nlj')->orderBy('sort_order')->get();
        $milestones = Lesson::where('track', 'milestone')->orderBy('sort_order')->get();

        foreach (Member::all() as $member) {
            $progress = match ($member->growth_stage) {
                'new' => ['fu' => 0, 'nlj' => 0, 'ms' => 0],
                'connected' => ['fu' => rand(2, 3), 'nlj' => 0, 'ms' => 0],
                'growing' => ['fu' => rand(5, 6), 'nlj' => rand(1, 2), 'ms' => 1],
                'serving' => ['fu' => 8, 'nlj' => rand(3, 5), 'ms' => 2],
                'leader_ready' => ['fu' => 8, 'nlj' => 8, 'ms' => 4],
            };

            if ($member->growth_stage !== 'new') {
                $member->update(['evangelism_date' => $member->created_at->copy()->subMonths(rand(1, 6))]);
            }

            $completed = [];
            for ($i = 0; $i < $progress['fu']; $i++) {
                $completed[] = $followUp[$i];
            }
            for ($i = 0; $i < $progress['nlj']; $i++) {
                $completed[] = $nlj[$i];
            }
            for ($i = 0; $i < $progress['ms']; $i++) {
                $completed[] = $milestones[$i];
            }

            foreach ($completed as $i => $lesson) {
                $lesson->members()->attach($member->id, [
                    'completed_at' => $member->created_at->copy()->addWeeks($i + 1),
                    'completed_by' => $admin?->id,
                ]);
            }
        }
    }

    // ── Growth logs — stage transition audit trail spread across 12 months ──
    private function seedGrowthLogs(?User $admin): void
    {
        $stages = ['new', 'connected', 'growing', 'serving', 'leader_ready'];

        foreach (Member::all() as $member) {
            $currentIdx = array_search($member->growth_stage, $stages);
            if ($currentIdx === false) {
                continue;
            }

            $baseDate = Carbon::create(2025, 7, 1)->addDays(rand(0, 270));

            for ($i = 0; $i <= $currentIdx; $i++) {
                $logDate = $baseDate->copy()->addWeeks($i * 5);
                if ($logDate->gt(now())) {
                    $logDate = now();
                }

                $log = new GrowthLog([
                    'member_id' => $member->id,
                    'old_stage' => $i === 0 ? null : $stages[$i - 1],
                    'new_stage' => $stages[$i],
                    'notes' => $i === 0 ? 'Initial entry into church community' : 'Stage progression',
                    'changed_by' => $admin?->id,
                ]);
                $log->created_at = $logDate;
                $log->updated_at = $logDate;
                $log->save();
            }
        }
    }

    // ── Events — worship services, cell groups, retreat, prayer, seminar ──
    private function seedEvents(?User $admin): Collection
    {
        $events = collect();

        // Bi-weekly Sunday worship (Jan–Jun 2026)
        $sundays = [
            '2026-01-04', '2026-01-18', '2026-02-01', '2026-02-15',
            '2026-03-01', '2026-03-15', '2026-04-05', '2026-04-19',
            '2026-05-03', '2026-05-17', '2026-06-07', '2026-06-21',
        ];
        foreach ($sundays as $i => $date) {
            $events->push(Event::create([
                'name' => 'Sunday Worship Service',
                'date' => $date,
                'type' => 'worship',
                'notes' => $i % 3 === 0 ? 'Holy Communion Sunday' : null,
                'created_by' => $admin?->id,
            ]));
        }

        // Cell group meetings
        foreach (['2026-02-08', '2026-03-22', '2026-05-10'] as $date) {
            $events->push(Event::create([
                'name' => 'Life Group Cell Meeting',
                'date' => $date,
                'type' => 'cell_group',
                'notes' => 'Combined cell group gathering',
                'created_by' => $admin?->id,
            ]));
        }

        // Encounter retreat
        $events->push(Event::create([
            'name' => 'Encounter God Retreat',
            'date' => '2026-04-12',
            'type' => 'encounter',
            'notes' => 'Weekend retreat — 3 sessions',
            'created_by' => $admin?->id,
        ]));

        // Prayer meetings
        foreach (['2026-02-28', '2026-05-30'] as $date) {
            $events->push(Event::create([
                'name' => 'Prayer and Fasting',
                'date' => $date,
                'type' => 'prayer',
                'notes' => 'Corporate prayer gathering',
                'created_by' => $admin?->id,
            ]));
        }

        // Seminar
        $events->push(Event::create([
            'name' => 'Leadership Seminar',
            'date' => '2026-03-07',
            'type' => 'seminar',
            'notes' => 'Intentional discipleship and leadership development',
            'created_by' => $admin?->id,
        ]));

        // Outreach
        $events->push(Event::create([
            'name' => 'Community Outreach',
            'date' => '2026-06-14',
            'type' => 'outreach',
            'notes' => 'Neighborhood evangelism and feeding program',
            'created_by' => $admin?->id,
        ]));

        return $events;
    }

    // ── Event attendance — random subset of active members per event ──
    private function seedEventAttendance(Collection $events): void
    {
        $activeMembers = Member::whereIn('status', ['member', 'attendee'])->get();
        $groupedMembers = Member::whereNotNull('group_id')->get();

        foreach ($events as $event) {
            $pool = match ($event->type) {
                'cell_group' => $groupedMembers,
                'encounter' => $activeMembers->random(min(40, $activeMembers->count())),
                'prayer' => $activeMembers->random(min(25, $activeMembers->count())),
                'worship' => $activeMembers->random(min((int) ($activeMembers->count() * 0.7), $activeMembers->count())),
                'seminar' => $activeMembers->filter(fn ($m) => in_array($m->growth_stage, ['serving', 'leader_ready'])),
                'outreach' => $activeMembers->random(min(30, $activeMembers->count())),
                default => $activeMembers->random(min(20, $activeMembers->count())),
            };

            $attendeeIds = $pool instanceof Collection
                ? $pool->pluck('id')->toArray()
                : $pool;

            if (! empty($attendeeIds)) {
                $event->attendees()->attach($attendeeIds);
            }
        }
    }

    // ── Households — group members by shared surnames ──
    private function seedHouseholds(): void
    {
        $surnames = [
            'Tano', 'Odero', 'Rogador', 'Sorra', 'Palmado', 'Celestial',
            'Agustin', 'Valdez', 'Tumobo', 'Calasicas', 'Bantatua', 'Larino',
        ];

        foreach ($surnames as $surname) {
            $members = Member::where('name', 'like', "%{$surname}%")->get();
            if ($members->count() < 2) {
                continue;
            }

            $hh = Household::create([
                'name' => "{$surname} Household",
                'address' => fake()->address(),
                'phone' => fake()->numerify('09#########'),
                'notes' => 'Family household',
            ]);

            foreach ($members as $m) {
                $m->update(['household_id' => $hh->id]);
            }
        }

        // A few more random households for LG leaders
        $leaders = Member::where('church_role', 'Life Group Leader')->take(4)->get();
        foreach ($leaders as $leader) {
            $hh = Household::create([
                'name' => "{$leader->name} Family",
                'address' => fake()->address(),
                'phone' => $leader->phone,
                'notes' => 'Leader household',
            ]);
            $leader->update(['household_id' => $hh->id]);

            // Assign a disciple to same household if any
            $disciple = Member::where('leader_id', $leader->id)->first();
            if ($disciple) {
                $disciple->update(['household_id' => $hh->id]);
            }
        }
    }

    // ── Ministry rosters — assign members to all 14 ministries ──
    private function seedMinistryAssignments(): void
    {
        $ministries = Ministry::all();
        $activeMembers = Member::whereIn('status', ['member', 'attendee'])->get();
        $leaders = Member::where('church_role', 'Life Group Leader')->get();

        foreach ($ministries as $ministry) {
            $rosterSize = rand(5, 12);
            $roster = $activeMembers->random(min($rosterSize, $activeMembers->count()));

            // Prefer a leader as ministry head
            $ministryLeader = $leaders->isNotEmpty() ? $leaders->random() : $roster->first();

            foreach ($roster as $m) {
                $role = $m->id === $ministryLeader?->id
                    ? 'leader'
                    : (fake()->boolean(20) ? 'assistant' : 'member');

                $ministry->members()->attach($m->id, ['role' => $role]);
            }
        }
    }

    // ── Giving records — tithes, offerings spread across 12 months ──
    private function seedGivingRecords(?User $admin, ?User $finance, Collection $events): void
    {
        $funds = Fund::all();
        $worshipEvents = $events->where('type', 'worship');
        $givingMembers = Member::where('status', 'member')->get();
        $types = ['tithe', 'offering', 'pledge', 'donation', 'others'];
        $typeWeights = ['tithe', 'tithe', 'tithe', 'tithe', 'tithe', 'tithe',
            'offering', 'offering', 'offering',
            'pledge', 'donation', 'others'];
        $currencies = ['PHP', 'PHP', 'PHP', 'PHP', 'PHP', 'PHP', 'PHP', 'PHP',
            'USD', 'EUR', 'GBP', 'SGD'];

        for ($month = 0; $month < 12; $month++) {
            $monthDate = Carbon::create(2025, 7, 1)->addMonths($month);
            $recordsThisMonth = rand(10, 16);
            $worshipEvent = $worshipEvents->skip(intval($month / 2))->first();

            for ($i = 0; $i < $recordsThisMonth; $i++) {
                $type = fake()->randomElement($typeWeights);
                $currency = fake()->randomElement($currencies);
                $amount = match ($type) {
                    'tithe' => fake()->randomFloat(2, 500, 5000),
                    'offering' => fake()->randomFloat(2, 200, 2000),
                    'pledge' => fake()->randomFloat(2, 1000, 10000),
                    'donation' => fake()->randomFloat(2, 100, 3000),
                    'others' => fake()->randomFloat(2, 100, 1000),
                };

                $givenAt = $monthDate->copy()->addDays(rand(0, 27));
                if ($givenAt->gt(now())) {
                    $givenAt = now();
                }

                $roll = rand(1, 10);
                $status = $roll <= 7 ? 'approved' : ($roll <= 9 ? 'pending' : 'rejected');

                $data = [
                    'member_id' => $givingMembers->random()->id,
                    'type' => $type,
                    'amount' => $amount,
                    'currency_iso' => $currency,
                    'given_at' => $givenAt->toDateString(),
                    'notes' => fake()->boolean(20) ? fake()->sentence() : null,
                    'recorded_by' => $finance?->id,
                    'status' => $status,
                ];

                // Link some to events and funds
                if ($type === 'tithe' && $worshipEvent && fake()->boolean(60)) {
                    $data['event_id'] = $worshipEvent->id;
                }
                if (($type === 'donation' || $type === 'pledge') && fake()->boolean(40)) {
                    $data['fund_id'] = $funds->random()->id;
                }

                if ($status === 'approved') {
                    $data['approved_by'] = $admin?->id;
                    $data['approved_at'] = $givenAt->copy()->addDays(rand(1, 3));
                } elseif ($status === 'rejected') {
                    $data['rejection_reason'] = fake()->randomElement([
                        'Duplicate entry',
                        'Incorrect amount — please verify',
                        'Member not found in records',
                    ]);
                }

                GivingRecord::create($data);
            }
        }
    }

    // ── Fund transactions — contributions and withdrawals ──
    private function seedFundTransactions(?User $admin, ?User $finance): void
    {
        $funds = Fund::all();
        $givingMembers = Member::where('status', 'member')->get();

        foreach ($funds as $fund) {
            $contributionCount = match ($fund->purpose) {
                'building' => 15,
                'missions' => 10,
                default => 8,
            };

            for ($i = 0; $i < $contributionCount; $i++) {
                $date = Carbon::create(2025, 7, 1)->addDays(rand(0, 330));
                if ($date->gt(now())) {
                    $date = now();
                }

                FundTransaction::create([
                    'fund_id' => $fund->id,
                    'type' => 'contribution',
                    'amount' => fake()->randomFloat(2, 500, 5000),
                    'currency_iso' => 'PHP',
                    'transaction_date' => $date->toDateString(),
                    'member_id' => $givingMembers->random()->id,
                    'description' => 'Contribution to '.$fund->name,
                    'recorded_by' => $finance?->id,
                ]);
            }

            // A few withdrawals
            $withdrawalCount = match ($fund->purpose) {
                'building' => 3,
                'missions' => 2,
                default => 1,
            };

            for ($i = 0; $i < $withdrawalCount; $i++) {
                $date = Carbon::create(2025, 7, 1)->addDays(rand(0, 330));
                if ($date->gt(now())) {
                    $date = now();
                }

                FundTransaction::create([
                    'fund_id' => $fund->id,
                    'type' => 'withdrawal',
                    'amount' => fake()->randomFloat(2, 1000, 10000),
                    'currency_iso' => 'PHP',
                    'transaction_date' => $date->toDateString(),
                    'member_id' => null,
                    'description' => fake()->randomElement([
                        'Building repair — '.$fund->name,
                        'Equipment purchase',
                        'Mission trip support',
                        'Operational expense',
                    ]),
                    'recorded_by' => $finance?->id,
                ]);
            }
        }
    }

    // ── Budgets with expenses — departmental allocations ──
    private function seedBudgets(?User $admin, ?User $finance): void
    {
        $budgetDefs = [
            ['name' => 'Worship Department',  'department' => 'Worship',     'period' => 'Q1 2026', 'allocated' => 80000],
            ['name' => 'Administration',      'department' => 'Admin',       'period' => 'Q1 2026', 'allocated' => 50000],
            ['name' => 'Outreach & Missions', 'department' => 'Outreach',    'period' => 'Q1 2026', 'allocated' => 60000],
            ['name' => "Children's Ministry", 'department' => 'Children',    'period' => 'Q1 2026', 'allocated' => 30000],
            ['name' => 'Building & Maintenance', 'department' => 'Facilities', 'period' => 'Q1 2026', 'allocated' => 100000],
        ];

        $categories = ['utilities', 'supplies', 'equipment', 'food', 'transport', 'honorarium', 'maintenance'];
        $expenseDescs = [
            'utilities' => ['Electricity bill', 'Water bill', 'Internet service'],
            'supplies' => ['Office supplies', 'Ministry materials', 'Printing and photocopy'],
            'equipment' => ['Sound system repair', 'Projector bulb replacement', 'Microphone set'],
            'food' => ['Fellowship meal', 'Snacks for cell group', 'Retreat catering'],
            'transport' => ['Fuel for outreach', 'Vehicle maintenance', 'Bus rental'],
            'honorarium' => ['Guest speaker honorarium', 'Musician stipend'],
            'maintenance' => ['Plumbing repair', 'Paint retouch', 'AC servicing'],
        ];

        foreach ($budgetDefs as $bd) {
            $budget = Budget::create([
                'name' => $bd['name'],
                'department' => $bd['department'],
                'period' => $bd['period'],
                'allocated_amount' => $bd['allocated'],
                'currency_iso' => 'PHP',
                'notes' => 'Quarterly departmental budget',
                'created_by' => $admin?->id,
            ]);

            $expenseCount = rand(3, 5);
            for ($i = 0; $i < $expenseCount; $i++) {
                $cat = fake()->randomElement($categories);
                $date = Carbon::create(2026, rand(1, 6), rand(1, 28));

                Expense::create([
                    'budget_id' => $budget->id,
                    'description' => fake()->randomElement($expenseDescs[$cat] ?? ['Miscellaneous expense']),
                    'amount' => fake()->randomFloat(2, 500, 15000),
                    'currency_iso' => 'PHP',
                    'expense_date' => $date->toDateString(),
                    'category' => $cat,
                    'notes' => null,
                    'recorded_by' => $finance?->id,
                ]);
            }
        }
    }

    // ── Service assignments — volunteer scheduling ──
    private function seedServiceAssignments(?User $admin, Collection $events): void
    {
        $ministries = Ministry::all();
        $recentEvents = $events->sortByDesc('date')->take(6);
        $activeMembers = Member::whereIn('status', ['member', 'attendee'])->get();
        $roles = ['leader', 'assistant', 'member', 'volunteer'];
        $statuses = ['assigned', 'assigned', 'assigned', 'confirmed', 'confirmed', 'declined'];

        for ($i = 0; $i < 30; $i++) {
            $event = $recentEvents->random();
            $ministry = $ministries->random();

            ServiceAssignment::create([
                'event_id' => $event->id,
                'ministry_id' => $ministry->id,
                'member_id' => $activeMembers->random()->id,
                'role' => fake()->randomElement($roles),
                'status' => fake()->randomElement($statuses),
                'notes' => fake()->boolean(20) ? fake()->sentence() : null,
                'created_by' => $admin?->id,
            ]);
        }
    }

    // ── Prayer requests — varied categories, priorities, statuses ──
    private function seedPrayerRequests(?User $admin, ?User $pastor, ?User $leader): void
    {
        $members = Member::whereIn('status', ['member', 'attendee'])->get();
        $categories = ['healing', 'family', 'employment', 'financial', 'salvation', 'counseling', 'other'];
        $priorities = ['low', 'normal', 'urgent'];
        $statuses = ['open', 'in_prayer', 'follow_up', 'closed'];

        $requestDefs = [
            ['title' => 'Healing for back pain', 'category' => 'healing', 'priority' => 'normal'],
            ['title' => 'Job interview guidance', 'category' => 'employment', 'priority' => 'urgent'],
            ['title' => 'Family reconciliation', 'category' => 'family', 'priority' => 'normal'],
            ['title' => 'Financial breakthrough', 'category' => 'financial', 'priority' => 'normal'],
            ['title' => 'Salvation for spouse', 'category' => 'salvation', 'priority' => 'normal'],
            ['title' => 'Direction for ministry', 'category' => 'counseling', 'priority' => 'low'],
            ['title' => 'Healing for child', 'category' => 'healing', 'priority' => 'urgent'],
            ['title' => 'Marriage restoration', 'category' => 'family', 'priority' => 'urgent'],
            ['title' => 'New job opportunity', 'category' => 'employment', 'priority' => 'normal'],
            ['title' => 'Provision for rent', 'category' => 'financial', 'priority' => 'normal'],
        ];

        foreach ($requestDefs as $i => $rd) {
            $status = $statuses[$i % count($statuses)];
            $answered = $status === 'closed' && fake()->boolean(60);
            $assignee = fake()->boolean(70) ? ($pastor?->id ?? $leader?->id) : null;

            PrayerRequest::create([
                'member_id' => $members->random()->id,
                'assigned_to' => $assignee,
                'created_by' => $admin?->id,
                'title' => $rd['title'],
                'description' => fake()->paragraph(2),
                'category' => $rd['category'],
                'priority' => $rd['priority'],
                'status' => $status,
                'is_confidential' => fake()->boolean(20),
                'is_answered' => $answered,
                'answered_at' => $answered ? Carbon::now()->subDays(rand(1, 30))->toDateString() : null,
                'answer_notes' => $answered ? fake()->sentence() : null,
            ]);
        }
    }

    // ── Notifications — sample alerts for admin and leader ──
    private function seedNotifications(?User $admin, ?User $leader): void
    {
        $adminNotifs = [
            ['type' => 'giving', 'title' => 'Pending giving approval', 'body' => '3 giving records awaiting your approval.'],
            ['type' => 'member', 'title' => 'New member joined', 'body' => 'A new visitor has been added to the church database.'],
            ['type' => 'system', 'title' => 'Weekly summary ready', 'body' => 'Your weekly church dashboard summary is available.'],
        ];

        foreach ($adminNotifs as $n) {
            Notification::create([
                'user_id' => $admin?->id,
                'type' => $n['type'],
                'title' => $n['title'],
                'body' => $n['body'],
                'data' => [],
                'read_at' => fake()->boolean(50) ? Carbon::now()->subHours(rand(1, 48)) : null,
            ]);
        }

        $leaderNotifs = [
            ['type' => 'giving', 'title' => 'Giving record approved', 'body' => 'Your submitted giving record has been approved.'],
            ['type' => 'assignment', 'title' => 'New service assignment', 'body' => 'You have been assigned to the next Sunday worship service.'],
        ];

        foreach ($leaderNotifs as $n) {
            Notification::create([
                'user_id' => $leader?->id,
                'type' => $n['type'],
                'title' => $n['title'],
                'body' => $n['body'],
                'data' => [],
                'read_at' => fake()->boolean(50) ? Carbon::now()->subHours(rand(1, 48)) : null,
            ]);
        }
    }
}
