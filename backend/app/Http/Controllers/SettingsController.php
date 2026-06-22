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
    ];

    /**
     * GET /api/settings
     * Returns all settings as a flat key→value object.
     */
    public function index(): JsonResponse
    {
        $rows = Setting::whereIn('key', self::ALLOWED_KEYS)->get()->pluck('value', 'key');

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
        ]);

        foreach ($validated as $key => $value) {
            Setting::set($key, $value);
        }

        // Return the full settings object after update
        return $this->index();
    }
}
