<?php

namespace App\Http\Controllers;

use App\Models\Group;
use App\Models\Member;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function stats(): JsonResponse
    {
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
        ]);
    }
}
