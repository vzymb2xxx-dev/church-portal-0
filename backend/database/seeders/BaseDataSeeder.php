<?php

namespace Database\Seeders;

use App\Models\Fund;
use App\Models\Lesson;
use App\Models\Ministry;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

/**
 * Base data that every install needs — runs with or without demo data.
 *
 * Seeds:
 *   - 4 system users (admin, pastor, finance, leader)
 *   - 4 default settings keys
 *   - 20 discipleship lessons (8 follow-up + 8 NLJ + 4 milestones)
 *   - 4 default ministries
 *   - 3 default funds (General, Building, Missions)
 *
 * Idempotent via firstOrCreate/updateOrCreate — safe to re-run.
 */
class BaseDataSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        // ── System Users ──
        User::updateOrCreate(
            ['email' => 'admin@church.local'],
            ['name' => 'Admin', 'password' => 'password', 'role' => 'super_admin', 'is_active' => true],
        );

        User::updateOrCreate(
            ['email' => 'pastor@church.local'],
            ['name' => 'Head Pastor', 'password' => 'password', 'role' => 'head_pastor', 'is_active' => true],
        );

        User::updateOrCreate(
            ['email' => 'finance@church.local'],
            ['name' => 'Finance Staff', 'password' => 'password', 'role' => 'finance_staff', 'is_active' => true],
        );

        User::updateOrCreate(
            ['email' => 'leader@church.local'],
            ['name' => 'Cell Leader', 'password' => 'password', 'role' => 'leader', 'is_active' => true],
        );

        // ── Settings ──
        Setting::set('setup_completed', 'true');
        Setting::set('demo_data_loaded', 'false');
        Setting::set('church_name', 'Celebration Church');
        Setting::set('default_currency', 'PHP');

        // ── Discipleship Lessons (8 follow-up + 8 NLJ + 4 milestones) ──
        $lessons = [
            // Follow-up lessons (L1-L8)
            ...collect(range(1, 8))->map(fn ($n) => [
                'name' => "Follow-up Lesson {$n}",
                'track' => 'follow_up',
                'sort_order' => $n,
            ]),
            // New Life Journey lessons (L1-L8)
            ...collect(range(1, 8))->map(fn ($n) => [
                'name' => "NLJ Lesson {$n}",
                'track' => 'nlj',
                'sort_order' => $n,
            ]),
            // Milestones
            ['name' => 'NLJ Orientation',  'track' => 'milestone', 'sort_order' => 1],
            ['name' => 'NLJ Retreat',      'track' => 'milestone', 'sort_order' => 2],
            ['name' => 'Water Baptism',    'track' => 'milestone', 'sort_order' => 3],
            ['name' => 'NLJ Graduation',   'track' => 'milestone', 'sort_order' => 4],
        ];

        foreach ($lessons as $data) {
            Lesson::firstOrCreate(
                ['name' => $data['name'], 'track' => $data['track']],
                $data
            );
        }

        // ── Kenosis Leadership Training tracks (6 tracks + 2 sub-tracks) ──
        $kenosisLessons = [
            ['name' => 'Kenosis ANT',                         'track' => 'kenosis', 'sort_order' => 1],
            ['name' => 'Kenosis ANT — C-STEP Training',       'track' => 'kenosis', 'sort_order' => 2],
            ['name' => 'Kenosis ELEPHANT',                    'track' => 'kenosis', 'sort_order' => 3],
            ['name' => 'Kenosis DOVE',                        'track' => 'kenosis', 'sort_order' => 4],
            ['name' => 'Kenosis DOVE — For Requirements',    'track' => 'kenosis', 'sort_order' => 5],
            ['name' => 'Kenosis OX',                          'track' => 'kenosis', 'sort_order' => 6],
            ['name' => 'Kenosis LION',                        'track' => 'kenosis', 'sort_order' => 7],
            ['name' => 'Kenosis MTC',                         'track' => 'kenosis', 'sort_order' => 8],
        ];

        foreach ($kenosisLessons as $data) {
            Lesson::firstOrCreate(
                ['name' => $data['name'], 'track' => $data['track']],
                $data
            );
        }

        // ── Default Ministries ──
        $ministries = [
            ['name' => 'Worship Team',       'description' => 'Sunday worship music and vocals'],
            ['name' => 'Media & Tech',       'description' => 'Sound, projection, and livestream'],
            ['name' => 'Ushering',           'description' => 'Welcome, seating, and offering collection'],
            ['name' => "Children's Church",  'description' => 'Kids ministry during Sunday service'],
        ];

        foreach ($ministries as $data) {
            Ministry::firstOrCreate(['name' => $data['name']], $data);
        }

        // ── Default Funds ──
        $funds = [
            ['name' => 'General Fund',       'purpose' => 'general',     'target_amount' => null,    'notes' => 'Day-to-day church operations.'],
            ['name' => 'Building Fund',      'purpose' => 'building',    'target_amount' => 500000, 'notes' => 'Facility construction and renovation.'],
            ['name' => 'Missions Fund',      'purpose' => 'missions',    'target_amount' => 200000, 'notes' => 'Local and international mission support.'],
        ];

        foreach ($funds as $data) {
            Fund::firstOrCreate(['name' => $data['name']], array_merge($data, [
                'currency_iso' => 'PHP',
                'active' => true,
            ]));
        }
    }
}
