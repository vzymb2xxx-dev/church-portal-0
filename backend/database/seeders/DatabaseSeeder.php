<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@church.local'],
            [
                'name' => 'Admin',
                'password' => 'password',
            ],
        );

        $this->call(DemoSeeder::class);

        \App\Models\Setting::set('setup_completed', 'true');
        \App\Models\Setting::set('church_name', 'Grace Fellowship');
    }
}
