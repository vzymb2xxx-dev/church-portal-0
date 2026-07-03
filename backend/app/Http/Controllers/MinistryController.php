<?php

namespace App\Http\Controllers;

use App\Models\Ministry;
use App\Models\Member;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MinistryController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Ministry::withCount('members')->latest();

        if ($request->has('search') && $request->input('search') !== '') {
            $query->where('name', 'like', '%'.$request->input('search').'%');
        }

        $perPage = min($request->integer('per_page', 50), 200);
        $page = $query->paginate($perPage);

        return response()->json([
            'data' => $page->getCollection()->map(fn (Ministry $m) => [
                'id' => $m->id,
                'name' => $m->name,
                'description' => $m->description,
                'members_count' => $m->members_count,
                'created_at' => $m->created_at,
            ]),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'total' => $page->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
        ]);

        $ministry = Ministry::create($validated);

        return response()->json($ministry, 201);
    }

    public function show(Ministry $ministry): JsonResponse
    {
        $ministry->load(['members' => fn ($q) => $q->orderByRaw("FIELD(pivot_role, 'leader', 'assistant', 'member')")]);

        // Eager-load completed lessons count for cross-link
        $completedCounts = \DB::table('lesson_member')
            ->whereIn('member_id', $ministry->members->pluck('id'))
            ->selectRaw('member_id, count(*) as cnt')
            ->groupBy('member_id')
            ->pluck('cnt', 'member_id');

        $totalLessons = \App\Models\Lesson::count();

        return response()->json([
            'id' => $ministry->id,
            'name' => $ministry->name,
            'description' => $ministry->description,
            'members' => $ministry->members->map(fn (Member $m) => [
                'id' => $m->id,
                'name' => $m->name,
                'status' => $m->status,
                'growth_stage' => $m->growth_stage,
                'pivot' => ['role' => $m->pivot->role],
                'lessons_completed' => $completedCounts[$m->id] ?? 0,
                'lessons_total' => $totalLessons,
            ]),
            'created_at' => $ministry->created_at,
        ]);
    }

    public function update(Request $request, Ministry $ministry): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
        ]);

        $ministry->update($validated);

        return response()->json($ministry);
    }

    public function destroy(Ministry $ministry): JsonResponse
    {
        $ministry->delete();

        return response()->json(['message' => 'Ministry deleted']);
    }

    public function syncMember(Request $request, Ministry $ministry): JsonResponse
    {
        $validated = $request->validate([
            'member_id' => ['required', 'exists:members,id'],
            'role' => ['sometimes', 'string', 'in:leader,assistant,member'],
        ]);

        $ministry->members()->syncWithoutDetaching([
            $validated['member_id'] => ['role' => $validated['role'] ?? 'member'],
        ]);

        return response()->json($this->memberList($ministry));
    }

    public function removeMember(Request $request, Ministry $ministry): JsonResponse
    {
        $validated = $request->validate([
            'member_id' => ['required', 'exists:members,id'],
        ]);

        $ministry->members()->detach([$validated['member_id']]);

        return response()->json($this->memberList($ministry));
    }

    private function memberList(Ministry $ministry): array
    {
        $ministry->load(['members' => fn ($q) => $q->orderByRaw("FIELD(pivot_role, 'leader', 'assistant', 'member')")]);

        return [
            'members' => $ministry->members->map(fn (Member $m) => [
                'id' => $m->id,
                'name' => $m->name,
                'status' => $m->status,
                'growth_stage' => $m->growth_stage,
                'pivot' => ['role' => $m->pivot->role],
            ]),
            'members_count' => $ministry->members->count(),
        ];
    }
}
