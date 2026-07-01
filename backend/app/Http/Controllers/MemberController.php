<?php

namespace App\Http\Controllers;

use App\Models\GrowthLog;
use App\Models\Member;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MemberController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Member::with(['group', 'leader', 'household', 'latestGrowthLog'])->latest();

        if ($request->has('search')) {
            $search = $request->input('search');
            $query->where('name', 'like', "%{$search}%")
                ->orWhere('phone', 'like', "%{$search}%")
                ->orWhere('email', 'like', "%{$search}%");
        }

        if ($request->has('status') && $request->input('status') !== '') {
            $query->where('status', $request->input('status'));
        }

        if ($request->has('growth_stage') && $request->input('growth_stage') !== '') {
            $query->where('growth_stage', $request->input('growth_stage'));
        }

        return response()->json($query->get()->map(fn (Member $member) => $this->profilePayload($member, $request, false)));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:255'],
            'status' => ['required', 'in:visitor,attendee,member'],
            'group_id' => ['nullable', 'exists:groups,id'],
            'leader_id' => ['nullable', 'exists:members,id'],
            'household_id' => ['nullable', 'exists:households,id'],
            'growth_stage' => ['required', 'in:new,connected,growing,serving,leader_ready'],
            'church_role' => ['nullable', 'string', 'max:255'],
            'evangelism_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
        ]);

        if (! empty($validated['leader_id']) && (int) $validated['leader_id'] === 0) {
            $validated['leader_id'] = null;
        }

        $member = Member::create($validated);

        return response()->json($this->profilePayload($member, $request), 201);
    }

    public function show(Request $request, Member $member): JsonResponse
    {
        return response()->json($this->profilePayload($member, $request));
    }

    public function update(Request $request, Member $member): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'phone' => ['sometimes', 'required', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:255'],
            'status' => ['sometimes', 'required', 'in:visitor,attendee,member'],
            'group_id' => ['nullable', 'exists:groups,id'],
            'household_id' => ['nullable', 'exists:households,id'],
            'leader_id' => ['nullable', 'exists:members,id', function ($attr, $val, $fail) use ($member) {
                if ((int) $val === $member->id) {
                    $fail('A member cannot be their own leader.');
                }
            }],
            'growth_stage' => ['sometimes', 'required', 'in:new,connected,growing,serving,leader_ready'],
            'growth_stage_note' => ['nullable', 'string'],
            'church_role' => ['nullable', 'string', 'max:255'],
            'evangelism_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
        ]);

        if (isset($validated['growth_stage']) && $validated['growth_stage'] !== $member->growth_stage) {
            GrowthLog::create([
                'member_id' => $member->id,
                'old_stage' => $member->growth_stage,
                'new_stage' => $validated['growth_stage'],
                'notes' => $validated['growth_stage_note'] ?? null,
                'changed_by' => $request->user()->id,
            ]);
        }

        unset($validated['growth_stage_note']);

        $member->update($validated);

        return response()->json($this->profilePayload($member, $request));
    }

    public function destroy(Member $member): JsonResponse
    {
        $member->delete();

        return response()->json(['message' => 'Member deleted']);
    }

    public function tree(): JsonResponse
    {
        $members = Member::with('group:id,name')
            ->get(['id', 'name', 'status', 'growth_stage', 'leader_id', 'group_id']);

        $byLeader = $members->groupBy('leader_id');

        $build = function (Member $m) use (&$build, $byLeader): array {
            return [
                'id' => $m->id,
                'name' => $m->name,
                'status' => $m->status,
                'growth_stage' => $m->growth_stage,
                'group' => $m->group?->only(['id', 'name']),
                'children' => ($byLeader[$m->id] ?? collect())->map($build)->values(),
            ];
        };

        return response()->json(($byLeader[null] ?? collect())->map($build)->values());
    }

    public function growthLogs(Member $member): JsonResponse
    {
        return response()->json($member->growthLogs()->with('changedBy')->get());
    }

    public function storeGrowthLog(Request $request, Member $member): JsonResponse
    {
        $validated = $request->validate([
            'new_stage' => ['required', 'in:new,connected,growing,serving,leader_ready'],
            'notes' => ['nullable', 'string'],
        ]);

        $log = GrowthLog::create([
            'member_id' => $member->id,
            'old_stage' => $member->growth_stage,
            'new_stage' => $validated['new_stage'],
            'notes' => $validated['notes'] ?? null,
            'changed_by' => $request->user()->id,
        ]);

        $member->update(['growth_stage' => $validated['new_stage']]);

        return response()->json($log->load('changedBy'), 201);
    }

    private function profilePayload(Member $member, Request $request, bool $detailed = true): array
    {
        $member->loadMissing(['group', 'leader', 'household']);

        if ($detailed) {
            $member->loadMissing(['disciples', 'growthLogs.changedBy']);
        }

        $payload = $member->toArray();
        $lastEvent = $member->attendedEvents()->latest('date')->first();
        $payload['attendance_summary'] = [
            'recent_count' => $member->attendedEvents()->latest('date')->take(8)->count(),
            'last_attended_at' => $lastEvent?->date?->toDateString(),
        ];

        if ($detailed) {
            $payload['recent_events'] = $member->attendedEvents()
                ->latest('date')
                ->take(5)
                ->get()
                ->map(fn ($event) => [
                    'id' => $event->id,
                    'name' => $event->name,
                    'date' => $event->date->toDateString(),
                    'type' => $event->type,
                ]);
        }

        if ($request->user()?->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff'])) {
            $latestGiving = $member->givingRecords()->latest('given_at')->first();
            $payload['giving_summary'] = [
                'records_count' => $member->givingRecords()->count(),
                'latest_given_at' => $latestGiving?->given_at?->toDateString(),
                // ponytail: group by currency_iso — cross-currency sums are meaningless
                'totals_by_currency' => $member->givingRecords()
                    ->reorder()
                    ->selectRaw('currency_iso, sum(amount) as total')
                    ->groupBy('currency_iso')
                    ->pluck('total', 'currency_iso')
                    ->map(fn ($v) => (float) $v)
                    ->toArray(),
            ];
        }

        return $payload;
    }
}
