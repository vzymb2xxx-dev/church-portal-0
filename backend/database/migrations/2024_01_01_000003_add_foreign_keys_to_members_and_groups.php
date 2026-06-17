<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('members', function (Blueprint $table) {
            $table->foreign('group_id')->references('id')->on('groups')->nullOnDelete();
        });

        Schema::table('groups', function (Blueprint $table) {
            $table->foreign('coordinator_id')->references('id')->on('members')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('groups', function (Blueprint $table) {
            $table->dropForeign(['coordinator_id']);
        });

        Schema::table('members', function (Blueprint $table) {
            $table->dropForeign(['group_id']);
        });
    }
};
