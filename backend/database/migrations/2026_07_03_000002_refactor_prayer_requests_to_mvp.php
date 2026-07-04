<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('prayer_requests', function (Blueprint $table) {
            // Drop foreign keys if they exist (constrained in original migration)
            $table->dropForeign(['member_id']);
            $table->dropForeign(['assigned_to']);

            // Drop legacy columns
            $table->dropColumn([
                'member_id',
                'assigned_to',
                'priority',
                'is_confidential',
                'is_answered',
                'answered_at',
                'answer_notes',
            ]);

            // Add MVP columns
            $table->string('visibility')->default('church_members')->after('category');
            $table->boolean('anonymous')->default(false)->after('visibility');
        });

        // Coerce old status values to MVP values:
        // open / in_prayer / follow_up → active; closed → closed
        DB::statement("UPDATE prayer_requests SET status = CASE WHEN status = 'closed' THEN 'closed' ELSE 'active' END");
    }

    public function down(): void
    {
        Schema::table('prayer_requests', function (Blueprint $table) {
            // Remove MVP columns
            $table->dropColumn(['visibility', 'anonymous']);

            // Recreate legacy columns (nullable for safety)
            $table->foreignId('member_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->string('priority')->default('normal')->nullable();
            $table->boolean('is_confidential')->default(false)->nullable();
            $table->boolean('is_answered')->default(false)->nullable();
            $table->date('answered_at')->nullable();
            $table->text('answer_notes')->nullable();
        });
    }
};
