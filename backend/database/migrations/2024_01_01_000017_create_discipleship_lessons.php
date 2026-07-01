<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('lessons', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            // ponytail: string column, not enum — avoids ALTER on track expansion
            $table->string('track'); // follow_up | nlj | milestone
            $table->integer('sort_order');
            $table->timestamps();
        });

        Schema::create('lesson_member', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lesson_id')->constrained()->cascadeOnDelete();
            $table->foreignId('member_id')->constrained()->cascadeOnDelete();
            $table->date('completed_at')->nullable();
            $table->foreignId('completed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->unique(['lesson_id', 'member_id']);
            $table->timestamps();
        });

        Schema::table('members', function (Blueprint $table) {
            $table->date('evangelism_date')->nullable()->after('notes');
            $table->string('church_role')->nullable()->after('growth_stage');
        });
    }

    public function down(): void
    {
        Schema::table('members', function (Blueprint $table) {
            $table->dropColumn(['evangelism_date', 'church_role']);
        });

        Schema::dropIfExists('lesson_member');
        Schema::dropIfExists('lessons');
    }
};
