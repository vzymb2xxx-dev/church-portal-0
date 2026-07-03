<?php

namespace Database\Seeders;

use App\Models\Fund;
use App\Models\Lesson;
use App\Models\Ministry;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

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

        User::updateOrCreate(
            ['email' => 'guest@church.local'],
            ['name' => 'Guest Demo', 'password' => Str::random(64), 'role' => 'guest', 'is_active' => true],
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

        // ── Ministries (14 — match AuxiliaryPage team dbName values exactly) ──
        $ministries = [
            // Technical
            ['name' => 'Worship Team',                      'description' => 'Leads the congregation in praise, worship, and musical celebration during services.'],
            ['name' => 'Media and Sound Team',              'description' => 'Manages audiovisual production, live streaming, camera operations, and audio engineering.'],
            ['name' => 'Electrical Maintenance',             'description' => 'Maintains sound fixtures, power grids, lighting rigs, and electrical safety protocols.'],
            // Environmental
            ['name' => 'Ushering Team',                     'description' => 'Welcomes attendees, manages seating, assists with collection of tithes, and maintains order.'],
            ['name' => 'Kitchen Team',                      'description' => 'Organizes food service, catering for special events, and maintains clean culinary operations.'],
            ['name' => 'Marshal Team',                      'description' => 'Ensures safety, manages parking, handles emergency response, and coordinates logistics.'],
            ['name' => 'Arts and Design',                   'description' => 'Creates service stage layouts, themes, banner illustrations, and graphic assets for events.'],
            ['name' => 'Landscaping and Exterior Development', 'description' => 'Beautifies outdoor areas, plant arrangements, grounds landscaping, and aesthetic design.'],
            ['name' => 'Church Building Maintenance',       'description' => 'Repairs building components, cleaning rosters, structural enhancements, and utilities.'],
            // Associations
            ['name' => 'Brotherhood Ministry',              'description' => 'Men coming together for discipleship, moral encouragement, and community service projects.'],
            ['name' => 'Womens Ministry',                  'description' => 'Women interceding, growing, and mentoring the female community through intentional discipleship.'],
            ['name' => 'Young Professionals Ministry',      'description' => 'Engaging working professionals in career growth, integrity teachings, and marketplace discipleship.'],
            ['name' => 'Youth Organization',                'description' => 'Inspiring secondary and university students in faith development, creative arts, and missions.'],
            ['name' => 'Celeb Kids Ministry',               'description' => 'Caring for infants and children, providing values teaching and Sunday School activities.'],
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
