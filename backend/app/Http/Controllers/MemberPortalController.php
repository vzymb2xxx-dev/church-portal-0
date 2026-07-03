<?php

namespace App\Http\Controllers;

use App\Models\Event;
use App\Models\GivingRecord;
use App\Models\GrowthLog;
use App\Models\Member;
use App\Models\ServiceAssignment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MemberPortalController extends Controller
{
    public function myProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        if (! $user->member_id) {
            return response()->json(['message' => 'No member profile linked to this account.'], 404);
        }

        $member = Member::with([
            'group:id,name',
            'leader:id,name',
            'household:id,name',
            'growthLogs' => fn ($q) => $q->take(10),
            'attendedEvents' => fn ($q) => $q->latest('date')->take(10),
        ])->findOrFail($user->member_id);

        // Giving history (only if user can view giving — same role gate)
        $givingRecords = null;
        if ($user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff'])) {
            $givingRecords = $member->givingRecords()->take(10)->get();
        }

        // Lesson progress
        $completedLessons = $member->lessons()->pluck('lesson_id')->toArray();

        // Service assignments
        $assignments = $member->serviceAssignments()
            ->with(['event:id,name,date', 'ministry:id,name'])
            ->latest()
            ->take(10)
            ->get();

        return response()->json([
            'member' => [
                'id' => $member->id,
                'name' => $member->name,
                'phone' => $member->phone,
                'email' => $member->email,
                'status' => $member->status,
                'growth_stage' => $member->growth_stage,
                'church_role' => $member->church_role,
                'evangelism_date' => $member->evangelism_date?->toDateString(),
                'notes' => $member->notes,
                'group' => $member->group?->only(['id', 'name']),
                'leader' => $member->leader?->only(['id', 'name']),
                'household' => $member->household?->only(['id', 'name']),
            ],
            'growth_logs' => $member->growthLogs->map(fn (GrowthLog $log) => [
                'id' => $log->id,
                'old_stage' => $log->old_stage,
                'new_stage' => $log->new_stage,
                'notes' => $log->notes,
                'created_at' => $log->created_at->toDateString(),
            ]),
            'recent_events' => $member->attendedEvents->map(fn (Event $e) => [
                'id' => $e->id,
                'name' => $e->name,
                'date' => $e->date->toDateString(),
                'type' => $e->type,
            ]),
            'giving_records' => $givingRecords?->map(fn (GivingRecord $r) => [
                'id' => $r->id,
                'type' => $r->type,
                'amount' => (float) $r->amount,
                'currency_iso' => $r->currency_iso,
                'given_at' => $r->given_at->toDateString(),
            ]),
            'completed_lessons' => $completedLessons,
            'service_assignments' => $assignments->map(fn (ServiceAssignment $a) => [
                'id' => $a->id,
                'role' => $a->role,
                'status' => $a->status,
                'event' => $a->event?->only(['id', 'name', 'date']),
                'ministry' => $a->ministry?->only(['id', 'name']),
            ]),
        ]);
    }
}
