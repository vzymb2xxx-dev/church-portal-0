<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('giving_records', function (Blueprint $table) {
            // ponytail: existing records are final — default 'approved'.
            // New leader submissions start 'pending' for approval workflow.
            $table->string('status')->default('approved')->after('notes');
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete()->after('status');
            $table->timestamp('approved_at')->nullable()->after('approved_by');
            $table->text('rejection_reason')->nullable()->after('approved_at');
        });
    }

    public function down(): void
    {
        Schema::table('giving_records', function (Blueprint $table) {
            $table->dropColumn(['status', 'approved_at', 'rejection_reason']);
            $table->dropConstrainedForeignId('approved_by');
        });
    }
};
