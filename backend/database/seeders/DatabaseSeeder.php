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
                'role' => 'super_admin',
                'is_active' => true,
            ],
        );

        User::updateOrCreate(
            ['email' => 'pastor@church.local'],
            [
                'name' => 'Head Pastor',
                'password' => 'password',
                'role' => 'head_pastor',
                'is_active' => true,
            ],
        );

        User::updateOrCreate(
            ['email' => 'finance@church.local'],
            [
                'name' => 'Finance Staff',
                'password' => 'password',
                'role' => 'finance_staff',
                'is_active' => true,
            ],
        );

        User::updateOrCreate(
            ['email' => 'leader@church.local'],
            [
                'name' => 'Cell Leader',
                'password' => 'password',
                'role' => 'leader',
                'is_active' => true,
            ],
        );

        $this->call(DemoSeeder::class);

        \App\Models\Setting::set('setup_completed', 'true');
        \App\Models\Setting::set('demo_data_loaded', 'true');
        \App\Models\Setting::set('church_name', 'Grace Fellowship');
        \App\Models\Setting::set('default_currency', 'PHP');
    }
}
