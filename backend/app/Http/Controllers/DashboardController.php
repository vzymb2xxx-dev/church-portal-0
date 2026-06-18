<?php

namespace App\Http\Controllers;

use App\Models\Group;
use App\Models\GrowthLog;
use App\Models\Member;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function stats(): JsonResponse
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

        return response()->json([
            'total_members' => Member::count(),
            'total_groups' => Group::count(),
            'by_status' => Member::selectRaw('status, count(*) as count')
                ->groupBy('status')
                ->pluck('count', 'status'),
            'by_growth_stage' => Member::selectRaw('growth_stage, count(*) as count')
                ->groupBy('growth_stage')
                ->pluck('count', 'growth_stage'),
            'recent_members' => Member::with('group')->latest()->take(5)->get(),
            'monthly_transitions' => $filled,
        ]);
    }
}
