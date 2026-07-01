<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('giving_records', function (Blueprint $table) {
            $table->foreignId('group_id')->nullable()->constrained()->nullOnDelete()->after('member_id');
        });
    }

    public function down(): void
    {
        Schema::table('giving_records', function (Blueprint $table) {
            $table->dropConstrainedForeignId('group_id');
        });
    }
};
