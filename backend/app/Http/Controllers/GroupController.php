<?php

namespace App\Http\Controllers;

use App\Models\Group;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GroupController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Group::with(['coordinator', 'members'])->latest();

        if ($request->has('search')) {
            $search = $request->input('search');
            $query->where('name', 'like', "%{$search}%");
        }

        return response()->json($query->get()->map(fn (Group $group) => $this->groupPayload($group)));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'coordinator_id' => ['nullable', 'exists:members,id'],
            'description' => ['nullable', 'string'],
        ]);

        $group = Group::create($validated);

        return response()->json($this->groupPayload($group->load(['coordinator', 'members'])), 201);
    }

    public function show(Group $group): JsonResponse
    {
        return response()->json($this->groupPayload($group->load(['coordinator', 'members'])));
    }

    public function update(Request $request, Group $group): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'coordinator_id' => ['nullable', 'exists:members,id'],
            'description' => ['nullable', 'string'],
        ]);

        $group->update($validated);

        return response()->json($this->groupPayload($group->load(['coordinator', 'members'])));
    }

    public function destroy(Group $group): JsonResponse
    {
        $group->delete();

        return response()->json(['message' => 'Group deleted']);
    }

    private function groupPayload(Group $group): array
    {
        $group->loadMissing(['coordinator', 'members']);

        $members = $group->members;
        $growthMix = $members->groupBy('growth_stage')->map->count();
        $recentEventIds = \App\Models\Event::where('type', 'cell_group')
            ->latest('date')
            ->take(4)
            ->pluck('id');

        $recentAttendance = $recentEventIds->isEmpty()
            ? 0
            : \Illuminate\Support\Facades\DB::table('event_member')
                ->join('members', 'members.id', '=', 'event_member.member_id')
                ->where('members.group_id', $group->id)
                ->whereIn('event_member.event_id', $recentEventIds)
                ->count();

        $payload = $group->toArray();
        $payload['health'] = [
            'member_count' => $members->count(),
            'leader_name' => $group->coordinator?->name,
            'recent_cell_attendance_count' => $recentAttendance,
            'growth_stage_mix' => [
                'new' => $growthMix->get('new', 0),
                'connected' => $growthMix->get('connected', 0),
                'growing' => $growthMix->get('growing', 0),
                'serving' => $growthMix->get('serving', 0),
                'leader_ready' => $growthMix->get('leader_ready', 0),
            ],
        ];

        return $payload;
    }
}
