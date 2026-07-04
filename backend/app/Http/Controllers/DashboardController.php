<?php

namespace App\Http\Controllers;

use App\Models\Group;
use App\Models\GrowthLog;
use App\Models\Member;
use App\Models\Event;
use App\Models\GivingRecord;
use App\Models\PrayerRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function stats(Request $request): JsonResponse
    {
        // Monthly growth transitions for the last 12 months
        $monthlyTransitions = GrowthLog::selectRaw(
            "DATE_FORMAT(created_at, '%Y-%m') as month, count(*) as count"
        )
            ->where('created_at', '>=', now()->subMonths(11)->startOfMonth())
            ->groupBy('month')
            ->orderBy('month')
            ->pluck('count', 'month');

        // Fill in missing months with zero
        $filled = [];
        for ($i = 11; $i >= 0; $i--) {
            $key = now()->subMonths($i)->format('Y-m');
            $filled[$key] = $monthlyTransitions[$key] ?? 0;
        }

        $payload = [
            'total_members' => Member::count(),
            'total_groups' => Group::count(),
            'total_events' => Event::count(),
            'by_status' => Member::selectRaw('status, count(*) as count')
                ->groupBy('status')
                ->pluck('count', 'status'),
            'by_growth_stage' => Member::selectRaw('growth_stage, count(*) as count')
                ->groupBy('growth_stage')
                ->pluck('count', 'growth_stage'),
            'recent_members' => Member::with('group')->latest()->take(5)->get(),
            'monthly_transitions' => $filled,
            'active_prayer_requests' => PrayerRequest::where('status', 'active')->count(),
            'answered_prayer_requests' => PrayerRequest::where('status', 'answered')->count(),
            'closed_prayer_requests' => PrayerRequest::where('status', 'closed')->count(),
        ];

        if ($request->user()?->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff'])) {
            // ponytail: group by currency_iso — summing across currencies is meaningless
            $payload['giving_totals'] = GivingRecord::selectRaw('currency_iso, sum(amount) as total')
                ->groupBy('currency_iso')
                ->pluck('total', 'currency_iso')
                ->map(fn($v) => (float) $v)
                ->toArray();
        }

        return response()->json($payload);
    }
}
