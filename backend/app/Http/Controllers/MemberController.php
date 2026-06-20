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
        $query = Member::with(['group', 'leader', 'latestGrowthLog'])->latest();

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

        return response()->json($query->get());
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
            'growth_stage' => ['required', 'in:new,connected,growing,serving,leader_ready'],
            'notes' => ['nullable', 'string'],
        ]);

        if (!empty($validated['leader_id']) && (int) $validated['leader_id'] === 0) {
            $validated['leader_id'] = null;
        }

        $member = Member::create($validated);

        return response()->json($member->load(['group', 'leader']), 201);
    }

    public function show(Member $member): JsonResponse
    {
        return response()->json($member->load(['group', 'leader', 'disciples', 'growthLogs.changedBy']));
    }

    public function update(Request $request, Member $member): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'phone' => ['sometimes', 'required', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:255'],
            'status' => ['sometimes', 'required', 'in:visitor,attendee,member'],
            'group_id' => ['nullable', 'exists:groups,id'],
            'leader_id' => ['nullable', 'exists:members,id', function ($attr, $val, $fail) use ($member) {
                if ((int) $val === $member->id) $fail('A member cannot be their own leader.');
            }],
            'growth_stage' => ['sometimes', 'required', 'in:new,connected,growing,serving,leader_ready'],
            'growth_stage_note' => ['nullable', 'string'],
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

        return response()->json($member->load(['group', 'leader', 'disciples', 'growthLogs.changedBy']));
    }

    public function destroy(Member $member): JsonResponse
    {
        $member->delete();

        return response()->json(['message' => 'Member deleted']);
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
}
