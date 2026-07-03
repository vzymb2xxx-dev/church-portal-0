<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SettingsController extends Controller
{
    // ponytail: allowed setting keys — whitelist prevents arbitrary key injection
    private const ALLOWED_KEYS = [
        'default_currency',
        'church_name',
        'setup_completed',
        'demo_data_loaded',
    ];

    /**
     * GET /api/settings
     * Returns all settings as a flat key→value object.
     */
    public function index(): JsonResponse
    {
        $rows = Setting::whereIn('key', self::ALLOWED_KEYS)->pluck('value', 'key');

        // Ensure every allowed key is present in the response (with null if unset)
        $result = collect(self::ALLOWED_KEYS)->mapWithKeys(fn($k) => [$k => $rows->get($k)])->all();

        return response()->json($result);
    }

    /**
     * PUT /api/settings
     * Accepts a subset of allowed keys and upserts them.
     */
    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'default_currency' => ['sometimes', 'required', 'string', 'in:USD,EUR,GBP,SGD,PHP'],
            'church_name'      => ['sometimes', 'nullable', 'string', 'max:255'],
            'setup_completed'  => ['sometimes', 'required', 'string', 'in:true,false'],
            'demo_data_loaded' => ['sometimes', 'required', 'string', 'in:true,false'],
        ]);

        foreach ($validated as $key => $value) {
            Setting::set($key, $value);
        }

        // Return the full settings object after update
        return $this->index();
    }

    /**
     * POST /api/settings/reset-church
     * Truncates transactional database tables and resets church settings.
     */
    public function resetChurch(Request $request): JsonResponse
    {
        $this->authorize('settings.reset');

        $connection = \Illuminate\Support\Facades\DB::connection();
        $dbDriver = $connection->getDriverName();

        if ($dbDriver === 'sqlite') {
            \Illuminate\Support\Facades\DB::statement('PRAGMA foreign_keys = OFF');
        } else {
            \Illuminate\Support\Facades\DB::statement('SET FOREIGN_KEY_CHECKS=0');
        }

        $tables = [
            'notifications',
            'service_assignments',
            'expenses',
            'budgets',
            'fund_transactions',
            'funds',
            'giving_records',
            'event_member',
            'events',
            'growth_logs',
            'lesson_member',
            'lessons',
            'ministry_join_requests',
            'ministry_member',
            'ministries',
            'members',
            'households',
            'groups',
        ];

        foreach ($tables as $table) {
            \Illuminate\Support\Facades\DB::table($table)->truncate();
        }

        if ($dbDriver === 'sqlite') {
            \Illuminate\Support\Facades\DB::statement('PRAGMA foreign_keys = ON');
        } else {
            \Illuminate\Support\Facades\DB::statement('SET FOREIGN_KEY_CHECKS=1');
        }

        // Re-seed base data (users, settings, lessons, ministries, funds)
        \Illuminate\Support\Facades\Artisan::call('db:seed', ['--class' => 'BaseDataSeeder']);

        Setting::set('church_name', null);
        Setting::set('setup_completed', 'false');
        Setting::set('demo_data_loaded', 'false');
        Setting::set('default_currency', 'PHP');

        return response()->json([
            'message' => 'Church data reset successfully, setup mode initiated.',
            'settings' => [
                'church_name' => null,
                'setup_completed' => 'false',
                'demo_data_loaded' => 'false',
                'default_currency' => 'PHP',
            ]
        ]);
    }

    /**
     * POST /api/settings/load-demo-data
     * Seeds the database with demo data and marks setup as completed.
     */
    public function loadDemoData(Request $request): JsonResponse
    {
        $this->authorize('settings.loadDemo');

        \Illuminate\Support\Facades\Artisan::call('db:seed', ['--class' => 'BaseDataSeeder']);
        \Illuminate\Support\Facades\Artisan::call('db:seed', ['--class' => 'DemoSeeder']);

        Setting::set('setup_completed', 'true');
        Setting::set('demo_data_loaded', 'true');
        Setting::set('church_name', 'Celebration Church');

        return $this->index();
    }
}
