<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('members', function (Blueprint $t) {
            $t->index(['group_id', 'leader_id', 'household_id', 'status', 'growth_stage']);
        });

        Schema::table('giving_records', function (Blueprint $t) {
            $t->index(['member_id', 'event_id', 'fund_id', 'group_id', 'status', 'given_at']);
        });

        Schema::table('notifications', function (Blueprint $t) {
            $t->index(['user_id', 'read_at']);
        });

        Schema::table('prayer_requests', function (Blueprint $t) {
            $t->index(['status', 'category', 'priority']);
        });

        Schema::table('service_assignments', function (Blueprint $t) {
            $t->index(['event_id', 'ministry_id', 'member_id', 'status']);
        });

        Schema::table('growth_logs', function (Blueprint $t) {
            $t->index('member_id');
        });
    }

    public function down(): void
    {
        Schema::table('members', function (Blueprint $t) {
            $t->dropIndex(['group_id', 'leader_id', 'household_id', 'status', 'growth_stage']);
        });

        Schema::table('giving_records', function (Blueprint $t) {
            $t->dropIndex(['member_id', 'event_id', 'fund_id', 'group_id', 'status', 'given_at']);
        });

        Schema::table('notifications', function (Blueprint $t) {
            $t->dropIndex(['user_id', 'read_at']);
        });

        Schema::table('prayer_requests', function (Blueprint $t) {
            $t->dropIndex(['status', 'category', 'priority']);
        });

        Schema::table('service_assignments', function (Blueprint $t) {
            $t->dropIndex(['event_id', 'ministry_id', 'member_id', 'status']);
        });

        Schema::table('growth_logs', function (Blueprint $t) {
            $t->dropIndex(['member_id']);
        });
    }
};
