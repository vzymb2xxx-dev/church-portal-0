<?php

namespace App\Http\Controllers;

use App\Models\Lesson;
use App\Models\Member;
use App\Models\Ministry;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DiscipleshipController extends Controller
{
    /** Valid lesson tracks — string column, not enum, so we validate here */
    private const TRACKS = 'follow_up,nlj,milestone,kenosis';

    public function index(Request $request): JsonResponse
    {
        // Return a flat array (not paginated) for the LessonsManager UI.
        // Kenosis track is managed via the dedicated kenosis enrollment endpoint.
        $lessons = Lesson::whereIn('track', ['follow_up', 'nlj', 'milestone'])
            ->orderBy('track')
            ->orderBy('sort_order')
            ->get(['id', 'name', 'track', 'sort_order']);

        return response()->json($lessons);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'track' => ['required', 'in:' . self::TRACKS],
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
            'track' => ['sometimes', 'required', 'in:' . self::TRACKS],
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
     * Returns NLJ lessons (follow_up, nlj, milestone) grouped by track,
     * plus members with their completed lesson IDs.
     * Kenosis track is intentionally excluded — use /kenosis-enrollment instead.
     * Optional ?group_id= filter.
     */
    public function monitoring(Request $request): JsonResponse
    {
        $lessons = Lesson::whereIn('track', ['follow_up', 'nlj', 'milestone'])
            ->orderBy('track')->orderBy('sort_order')->get()->groupBy('track');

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
                'ministries' => $member->ministries->map(fn (Ministry $m) => ['id' => $m->id, 'name' => $m->name, 'role' => $m->pivot->role]), // @phpstan-ignore property.notFound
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

        $members = $query->orderBy('name')->get(['id', 'name', 'phone', 'status', 'growth_stage', 'church_role', 'notes', 'group_id', 'leader_id']);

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
                'notes' => $member->notes,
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

    /**
     * GET /api/discipleship/kenosis-enrollment
     * Returns Kenosis leadership training tracks and the members enrolled in each.
     * Optional ?group_id= and ?search= filters.
     */
    public function kenosisEnrollment(Request $request): JsonResponse
    {
        $tracks = Lesson::where('track', 'kenosis')
            ->orderBy('sort_order')
            ->get(['id', 'name', 'sort_order']);

        $lessonIds = $tracks->pluck('id');

        // Only members enrolled in at least one kenosis lesson
        $enrolledMemberIds = \DB::table('lesson_member')
            ->whereIn('lesson_id', $lessonIds)
            ->pluck('member_id')
            ->unique();

        $query = Member::with(['group:id,name', 'leader:id,name'])
            ->select(['id', 'name', 'phone', 'status', 'growth_stage', 'church_role', 'group_id', 'leader_id'])
            ->whereIn('id', $enrolledMemberIds);

        if ($request->has('group_id') && $request->input('group_id') !== '') {
            $query->where('group_id', $request->input('group_id'));
        }

        if ($request->has('search') && $request->input('search') !== '') {
            $query->where('name', 'like', '%' . $request->input('search') . '%');
        }

        $members = $query->orderBy('name')->get();

        $enrollments = \DB::table('lesson_member')
            ->whereIn('lesson_id', $lessonIds)
            ->whereIn('member_id', $members->pluck('id'))
            ->get()
            ->groupBy('member_id');

        return response()->json([
            'tracks' => $tracks->map(fn (Lesson $l) => [
                'id' => $l->id,
                'name' => $l->name,
                'sort_order' => $l->sort_order,
                // Short label: "Kenosis ANT — C-STEP Training" → "ANT · C-STEP"
                'label' => trim(str_replace(['Kenosis ', ' — '], ['', ' · '], $l->name)),
            ]),
            'members' => $members->map(fn (Member $member) => [
                'id' => $member->id,
                'name' => $member->name,
                'status' => $member->status,
                'growth_stage' => $member->growth_stage,
                'church_role' => $member->church_role,
                'group' => $member->group?->only(['id', 'name']),
                'leader' => $member->leader?->only(['id', 'name']),
                // enrolled_tracks: lesson_id → completed_at (null if not yet completed)
                'enrolled_tracks' => collect($enrollments[$member->id] ?? [])
                    ->mapWithKeys(fn ($row) => [$row->lesson_id => $row->completed_at])
                    ->toArray(),
            ]),
        ]);
    }
}
