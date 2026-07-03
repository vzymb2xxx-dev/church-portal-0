<?php

namespace App\Http\Controllers;

use App\Models\PrayerRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PrayerRequestController extends Controller
{
    private const CATEGORIES = ['healing', 'family', 'employment', 'financial', 'salvation', 'counseling', 'other'];
    private const PRIORITIES = ['low', 'normal', 'urgent'];
    private const STATUSES = ['open', 'in_prayer', 'follow_up', 'closed'];

    private function canManageConfidential(Request $request, PrayerRequest $prayerRequest): bool
    {
        $user = $request->user();

        return in_array($user->role, ['super_admin', 'head_pastor'], true)
            || $prayerRequest->assigned_to === $user->id
            || $prayerRequest->created_by === $user->id;
    }

    public function index(Request $request): JsonResponse
    {
        $query = PrayerRequest::with([
            'member:id,name',
            'assignee:id,name,email,role,is_active',
            'creator:id,name,email,role,is_active',
        ])->latest();

        if (!in_array($request->user()->role, ['super_admin', 'head_pastor'], true)) {
            $userId = $request->user()->id;
            $query->where(function ($q) use ($userId) {
                $q->where('is_confidential', false)
                    ->orWhere('assigned_to', $userId)
                    ->orWhere('created_by', $userId);
            });
        }

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhereHas('member', fn($m) => $m->where('name', 'like', "%{$search}%"));
            });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->filled('category')) {
            $query->where('category', $request->input('category'));
        }

        if ($request->filled('priority')) {
            $query->where('priority', $request->input('priority'));
        }

        $perPage = min($request->integer('per_page', 50), 200);
        $page = $query->paginate($perPage);

        return response()->json([
            'data' => $page->items(),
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
            'member_id' => ['nullable', 'exists:members,id'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'category' => ['required', Rule::in(self::CATEGORIES)],
            'priority' => ['required', Rule::in(self::PRIORITIES)],
            'status' => ['required', Rule::in(self::STATUSES)],
            'is_confidential' => ['sometimes', 'boolean'],
            'is_answered' => ['sometimes', 'boolean'],
            'answered_at' => ['nullable', 'date'],
            'answer_notes' => ['nullable', 'string'],
        ]);

        $validated['created_by'] = $request->user()->id;

        if (!($validated['is_answered'] ?? false)) {
            $validated['answered_at'] = null;
            $validated['answer_notes'] = null;
        }

        $prayerRequest = PrayerRequest::create($validated);

        return response()->json($prayerRequest->load(['member:id,name', 'assignee:id,name,email,role,is_active', 'creator:id,name,email,role,is_active']), 201);
    }

    public function update(Request $request, PrayerRequest $prayerRequest): JsonResponse
    {
        if ($prayerRequest->is_confidential && !$this->canManageConfidential($request, $prayerRequest)) {
            return response()->json(['message' => 'This prayer request is confidential.'], 403);
        }

        $validated = $request->validate([
            'member_id' => ['nullable', 'exists:members,id'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'category' => ['sometimes', 'required', Rule::in(self::CATEGORIES)],
            'priority' => ['sometimes', 'required', Rule::in(self::PRIORITIES)],
            'status' => ['sometimes', 'required', Rule::in(self::STATUSES)],
            'is_confidential' => ['sometimes', 'boolean'],
            'is_answered' => ['sometimes', 'boolean'],
            'answered_at' => ['nullable', 'date'],
            'answer_notes' => ['nullable', 'string'],
        ]);

        if (array_key_exists('is_answered', $validated) && !$validated['is_answered']) {
            $validated['answered_at'] = null;
            $validated['answer_notes'] = null;
        }

        $prayerRequest->update($validated);

        return response()->json($prayerRequest->load(['member:id,name', 'assignee:id,name,email,role,is_active', 'creator:id,name,email,role,is_active']));
    }

    public function destroy(Request $request, PrayerRequest $prayerRequest): JsonResponse
    {
        if ($prayerRequest->is_confidential && !$this->canManageConfidential($request, $prayerRequest)) {
            return response()->json(['message' => 'This prayer request is confidential.'], 403);
        }

        $prayerRequest->delete();

        return response()->json(['message' => 'Prayer request deleted.']);
    }
}
