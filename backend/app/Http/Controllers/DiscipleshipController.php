<?php

namespace App\Http\Controllers;

use App\Models\Lesson;
use App\Models\Member;
use App\Models\Ministry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DiscipleshipController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Lesson::orderBy('track')->orderBy('sort_order');

        $perPage = min($request->integer('per_page', 50), 200);
        $page = $query->paginate($perPage);

        return response()->json([
            'data' => $page->getCollection()->map(fn (Lesson $l) => [
                'id' => $l->id,
                'name' => $l->name,
                'track' => $l->track,
                'sort_order' => $l->sort_order,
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
            'track' => ['required', 'in:follow_up,nlj,milestone'],
            'sort_order' => ['sometimes', 'integer'],
        ]);

        if (!isset($validated['sort_order'])) {
            $validated['sort_order'] = (Lesson::where('track', $validated['track'])->max('sort_order') ?? 0) + 1;
        }

        $lesson = Lesson::create($validated);

        return response()->json($lesson, 201);
    }

    public function update(Request $request, Lesson $lesson): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'track' => ['sometimes', 'required', 'in:follow_up,nlj,milestone'],
            'sort_order' => ['sometimes', 'integer'],
        ]);

        $lesson->update($validated);

        return response()->json($lesson);
    }

    public function destroy(Lesson $lesson): JsonResponse
    {
        $lesson->delete();

        return response()->json(['message' => 'Lesson deleted']);
    }

    /**
     * GET /api/discipleship/monitoring
     * Returns lessons (grouped by track) + members with their completed lesson IDs.
     * Optional ?group_id= filter.
     */
    public function monitoring(Request $request): JsonResponse
    {
        $lessons = Lesson::orderBy('track')->orderBy('sort_order')->get()->groupBy('track');

        $query = Member::with(['group:id,name', 'leader:id,name', 'ministries:id,name'])
            ->select(['id', 'name', 'phone', 'status', 'growth_stage', 'church_role', 'evangelism_date', 'group_id', 'leader_id']);

        if ($request->has('group_id') && $request->input('group_id') !== '') {
            $query->where('group_id', $request->input('group_id'));
        }

        if ($request->has('search') && $request->input('search') !== '') {
            $search = $request->input('search');
            $query->where('name', 'like', "%{$search}%");
        }

        $members = $query->orderBy('name')->get();

        // Eager-load completed lessons as a simple map
        $completedByMember = \DB::table('lesson_member')
            ->whereIn('member_id', $members->pluck('id'))
            ->get()
            ->groupBy('member_id')
            ->map(fn ($rows) => $rows->pluck('lesson_id')->toArray());

        return response()->json([
            'lessons' => $lessons,
            'members' => $members->map(fn (Member $member) => [
                'id' => $member->id,
                'name' => $member->name,
                'phone' => $member->phone,
                'status' => $member->status,
                'growth_stage' => $member->growth_stage,
                'church_role' => $member->church_role,
                'evangelism_date' => $member->evangelism_date?->toDateString(),
                'group' => $member->group?->only(['id', 'name']),
                'leader' => $member->leader?->only(['id', 'name']),
                'completed_lessons' => $completedByMember[$member->id] ?? [],
                'ministries' => $member->ministries->map(fn (Ministry $m) => ['id' => $m->id, 'name' => $m->name, 'role' => $m->pivot->role]),
            ]),
        ]);
    }

    /**
     * POST /api/discipleship/lessons/{lesson}/toggle
     * Toggles a lesson completion for a member.
     */
    public function toggleLesson(Request $request, Lesson $lesson): JsonResponse
    {
        $validated = $request->validate([
            'member_id' => ['required', 'exists:members,id'],
        ]);

        $member = Member::find($validated['member_id']);
        $existing = $member->lessons()->where('lesson_id', $lesson->id)->first();

        if ($existing) {
            $member->lessons()->detach($lesson->id);

            return response()->json(['completed' => false, 'lesson_id' => $lesson->id, 'member_id' => $member->id]);
        }

        $member->lessons()->attach($lesson->id, [
            'completed_at' => now()->toDateString(),
            'completed_by' => $request->user()->id,
        ]);

        return response()->json(['completed' => true, 'lesson_id' => $lesson->id, 'member_id' => $member->id], 201);
    }

    /**
     * GET /api/discipleship/life-group-report
     * Returns members grouped into 3 tiers: functional, feasible, foundational.
     * Optional ?group_id= filter.
     *
     * Mapping (from pastor form):
     *   Foundational (Under Follow Up) = status=visitor OR growth_stage=new
     *   Feasible (1 Basic Lifestyle)  = status=attendee OR growth_stage=connected
     *   Functional (2-4 Basic Lifestyles) = status=member AND growth_stage IN (growing, serving, leader_ready)
     */
    public function lifeGroupReport(Request $request): JsonResponse
    {
        $query = Member::with(['group:id,name', 'leader:id,name']);

        if ($request->has('group_id') && $request->input('group_id') !== '') {
            $query->where('group_id', $request->input('group_id'));
        }

        $members = $query->orderBy('name')->get(['id', 'name', 'phone', 'status', 'growth_stage', 'church_role', 'group_id', 'leader_id']);

        $categorize = function (Member $m): string {
            if ($m->status === 'visitor' || $m->growth_stage === 'new') {
                return 'foundational';
            }
            if ($m->status === 'attendee' || $m->growth_stage === 'connected') {
                return 'feasible';
            }

            return 'functional';
        };

        $grouped = ['functional' => [], 'feasible' => [], 'foundational' => []];

        foreach ($members as $member) {
            $tier = $categorize($member);
            $grouped[$tier][] = [
                'id' => $member->id,
                'name' => $member->name,
                'phone' => $member->phone,
                'status' => $member->status,
                'growth_stage' => $member->growth_stage,
                'church_role' => $member->church_role,
                'group' => $member->group?->only(['id', 'name']),
                'leader' => $member->leader?->only(['id', 'name']),
            ];
        }

        return response()->json([
            'tiers' => $grouped,
            'totals' => [
                'functional' => count($grouped['functional']),
                'feasible' => count($grouped['feasible']),
                'foundational' => count($grouped['foundational']),
                'total' => $members->count(),
            ],
        ]);
    }
}
