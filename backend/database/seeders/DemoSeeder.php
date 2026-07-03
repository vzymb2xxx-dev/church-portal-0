<?php

namespace Database\Seeders;

use App\Models\Group;
use App\Models\Lesson;
use App\Models\Member;
use App\Models\User;
use Illuminate\Database\Seeder;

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
            ['name' => 'Val',             'notes' => 'Kenosis ANT student'],
            ['name' => 'Frank',           'notes' => 'Kenosis ANT student'],
            ['name' => 'Denzo',           'notes' => 'Kenosis ELEPHANT/DOVE student'],   // "DENZO" in source
            ['name' => 'Michael Bernardo','notes' => 'Kenosis ELEPHANT student'],
            ['name' => 'Mariah Kelsoe',   'notes' => 'Kenosis ELEPHANT student'],
            ['name' => 'Pauline Celestial','notes' => 'Kenosis DOVE student'],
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
            // ANT track: Rhiona, Brian Caparas, Val, Frank, Jerome Luna, Charlotte Odero, Tito Meng
            'Kenosis ANT' => [
                'Rhiona', 'Brian Caparas', 'Val', 'Frank',
                'Jerome Luna', 'Charlotte Odero', 'Tito Meng',
            ],
            // ANT — C-STEP Training: Francine Valdez, Mhei Campana, Sofia Campaban, Claire Jose
            // (source: CLARISSE JOSE → closest match is Claire Jose in our DB)
            'Kenosis ANT — C-STEP Training' => [
                'Francine Valdez', 'Mhei Campana', 'Sofia Campaban', 'Claire Jose',
            ],
            // ELEPHANT: Alex Tumobo, Denzo, Michael Bernardo, Jenece Gutaba, Maricel Odero, Mariah Kelsoe
            'Kenosis ELEPHANT' => [
                'Alex Tumobo', 'Denzo', 'Michael Bernardo',
                'Jenece Gutaba', 'Maricel Odero', 'Mariah Kelsoe',
            ],
            // DOVE: Arnold Bantatua, Pauline Celestial, Angelica Tolete, Kayle Calasicas,
            //       Bernaldo Odero, Tita Pen, Kevin Strong, John Cubol, Denzo, Lil John,
            //       Thet Aquino, Rose Sorra
            'Kenosis DOVE' => [
                'Arnold Bantatua', 'Pauline Celestial', 'Angelica Tolete', 'Kayle Calasicas',
                'Bernaldo Odero', 'Tita Pen', 'Kevin Strong', 'John Cubol',
                'Denzo', 'Lil John', 'Thet Aquino', 'Rose Sorra',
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
    }
}
