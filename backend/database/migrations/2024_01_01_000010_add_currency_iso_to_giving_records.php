<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('giving_records', function (Blueprint $table) {
            // ponytail: currency_iso stamps each record with the ISO code it was entered in.
            // Amounts are stored as-entered (no server-side conversion) so historical data
            // is never silently altered when exchange rates change.
            $table->string('currency_iso', 3)->default('USD')->after('amount');
        });

        // Backfill existing rows — assume USD since that was the implicit base
        DB::table('giving_records')->whereNull('currency_iso')->update(['currency_iso' => 'USD']);
    }

    public function down(): void
    {
        Schema::table('giving_records', function (Blueprint $table) {
            $table->dropColumn('currency_iso');
        });
    }
};
