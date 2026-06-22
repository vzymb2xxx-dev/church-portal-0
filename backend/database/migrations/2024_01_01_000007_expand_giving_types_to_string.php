<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // ponytail: string column > enum — avoids ALTER ENUM pain on every type addition
        DB::statement('ALTER TABLE giving_records MODIFY COLUMN type VARCHAR(20) NOT NULL');
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE giving_records MODIFY COLUMN type ENUM('tithe', 'offering') NOT NULL");
    }
};
