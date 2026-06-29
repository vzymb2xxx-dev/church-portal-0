<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('settings', function (Blueprint $table) {
            $table->id();
            // ponytail: key-value store for church-wide settings.
            // Using a unique key column lets us upsert individual settings without
            // touching unrelated ones. No JSON blob — keeps queries simple.
            $table->string('key')->unique();
            $table->text('value')->nullable();
            $table->timestamps();
        });

        // Seed the default settings
        DB::table('settings')->insert([
            [
                'key'        => 'default_currency',
                'value'      => 'PHP',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key'        => 'setup_completed',
                'value'      => 'false',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'key'        => 'demo_data_loaded',
                'value'      => 'false',
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('settings');
    }
};
