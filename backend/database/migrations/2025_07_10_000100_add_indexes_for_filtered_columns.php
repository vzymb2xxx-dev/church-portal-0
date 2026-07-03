<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('members', function (Blueprint $t) {
            $t->index(['group_id', 'leader_id', 'household_id', 'status', 'growth_stage'], 'members_filter_idx');
        });

        Schema::table('giving_records', function (Blueprint $t) {
            $t->index(['member_id', 'event_id', 'fund_id', 'group_id', 'status', 'given_at'], 'giving_filter_idx');
        });

        Schema::table('notifications', function (Blueprint $t) {
            $t->index(['user_id', 'read_at'], 'notifications_user_read_idx');
        });

        Schema::table('prayer_requests', function (Blueprint $t) {
            $t->index(['status', 'category', 'priority'], 'prayer_filter_idx');
        });

        Schema::table('service_assignments', function (Blueprint $t) {
            $t->index(['event_id', 'ministry_id', 'member_id', 'status'], 'service_assign_filter_idx');
        });

        Schema::table('growth_logs', function (Blueprint $t) {
            $t->index('member_id', 'growth_logs_member_idx');
        });
    }

    public function down(): void
    {
        Schema::table('members', function (Blueprint $t) {
            $t->dropIndex('members_filter_idx');
        });

        Schema::table('giving_records', function (Blueprint $t) {
            $t->dropIndex('giving_filter_idx');
        });

        Schema::table('notifications', function (Blueprint $t) {
            $t->dropIndex('notifications_user_read_idx');
        });

        Schema::table('prayer_requests', function (Blueprint $t) {
            $t->dropIndex('prayer_filter_idx');
        });

        Schema::table('service_assignments', function (Blueprint $t) {
            $t->dropIndex('service_assign_filter_idx');
        });

        Schema::table('growth_logs', function (Blueprint $t) {
            $t->dropIndex('growth_logs_member_idx');
        });
    }
};
