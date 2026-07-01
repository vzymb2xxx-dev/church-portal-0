<?php

namespace App\Http\Controllers;

use App\Models\Event;
use App\Models\GrowthLog;
use App\Models\Member;
use App\Models\ServiceAssignment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AnalyticsController extends Controller
{
    public function pastoral(Request $request): JsonResponse
    {
        // Growth funnel: count members at each stage
        $funnel = Member::selectRaw('growth_stage, count(*) as count')
            ->groupBy('growth_stage')
            ->pluck('count', 'growth_stage');

        // Status distribution
        $byStatus = Member::selectRaw('status, count(*) as count')
            ->groupBy('status')
            ->pluck('count', 'status');

        // Care gaps: members who haven't attended any event in the last 4 weeks
        $recentEventIds = Event::where('date', '>=', now()->subWeeks(4))->pluck('id');
        $recentAttendeeIds = \DB::table('event_member')
            ->whereIn('event_id', $recentEventIds)
            ->pluck('member_id')
            ->unique();

        $careGaps = Member::whereNotIn('id', $recentAttendeeIds)
            ->where('status', '!=', 'visitor')
            ->with(['group:id,name', 'leader:id,name'])
            ->select(['id', 'name', 'phone', 'status', 'growth_stage', 'group_id', 'leader_id'])
            ->orderBy('name')
            ->get()
            ->map(fn (Member $m) => [
                'id' => $m->id,
                'name' => $m->name,
                'phone' => $m->phone,
                'status' => $m->status,
                'growth_stage' => $m->growth_stage,
                'group' => $m->group?->only(['id', 'name']),
                'leader' => $m->leader?->only(['id', 'name']),
            ]);

        // Leader multiplication: disciples per leader
        $leaderStats = Member::whereNotNull('leader_id')
            ->selectRaw('leader_id, count(*) as disciples')
            ->groupBy('leader_id')
            ->having('disciples', '>', 0)
            ->pluck('disciples', 'leader_id');

        $leaders = Member::whereIn('id', $leaderStats->keys())
            ->withCount('disciples')
            ->having('disciples_count', '>', 0)
            ->orderByDesc('disciples_count')
            ->take(15)
            ->get()
            ->map(fn (Member $m) => [
                'id' => $m->id,
                'name' => $m->name,
                'church_role' => $m->church_role,
                'disciples_count' => $m->disciples_count,
            ]);

        // Attendance trend (last 6 worship events)
        $recentEvents = Event::where('type', 'worship')
            ->withCount('attendees')
            ->latest('date')
            ->take(6)
            ->get()
            ->reverse()
            ->values()
            ->map(fn (Event $e) => [
                'id' => $e->id,
                'name' => $e->name,
                'date' => $e->date->toDateString(),
                'attendees_count' => $e->attendees_count,
            ]);

        // Growth transitions (last 12 months)
        $transitions = GrowthLog::selectRaw("DATE_FORMAT(created_at, '%Y-%m') as month, count(*) as count")
            ->where('created_at', '>=', now()->subMonths(11)->startOfMonth())
            ->groupBy('month')
            ->orderBy('month')
            ->pluck('count', 'month');

        $months = collect(range(0, 11))->map(fn ($i) => now()->subMonths(11 - $i)->format('Y-m'));
        $filledTransitions = $months->mapWithKeys(fn ($m) => [$m => $transitions[$m] ?? 0])->toArray();

        // Pending service assignments
        $pendingAssignments = ServiceAssignment::where('status', 'assigned')->count();
        $confirmedAssignments = ServiceAssignment::where('status', 'confirmed')->count();

        return response()->json([
            'growth_funnel' => $funnel,
            'by_status' => $byStatus,
            'care_gaps' => $careGaps,
            'care_gaps_count' => $careGaps->count(),
            'leader_multiplication' => $leaders,
            'attendance_trend' => $recentEvents,
            'monthly_transitions' => $filledTransitions,
            'service_assignments' => [
                'pending' => $pendingAssignments,
                'confirmed' => $confirmedAssignments,
            ],
        ]);
    }
}
