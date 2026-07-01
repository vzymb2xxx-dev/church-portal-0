<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        // Base data: users, settings, lessons, ministries, funds — always loaded
        $this->call(BaseDataSeeder::class);

        // Demo data: members, groups, events, giving, households — only with --seed
        $this->call(DemoSeeder::class);

        // Mark demo data as loaded after DemoSeeder runs
        \App\Models\Setting::set('demo_data_loaded', 'true');
    }
}
