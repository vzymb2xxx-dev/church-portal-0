<?php

namespace App\Http\Controllers;

use App\Http\Requests\PrayerRequestRequest;
use App\Models\PrayerRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PrayerRequestController extends Controller
{
    private const LEADER_ROLES = ['super_admin', 'head_pastor', 'lead_pastor', 'life_group_leader'];

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $isLeader = $user->hasAnyRole(self::LEADER_ROLES);

        $query = PrayerRequest::with('creator:id,name')->latest();

        if (!$isLeader) {
            $query->where('visibility', 'church_members');
        }

        if ($request->filled('search')) {
            $s = $request->input('search');
            $query->where(fn($q) =>
                $q->where('title', 'like', "%{$s}%")
                  ->orWhere('description', 'like', "%{$s}%")
            );
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        $page = $query->paginate(20);

        return response()->json([
            'data' => $page->items(),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page'    => $page->lastPage(),
                'total'        => $page->total(),
            ],
        ]);
    }

    public function store(PrayerRequestRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $user = $request->user();
        $isLeader = $user->hasAnyRole(self::LEADER_ROLES);

        if (!$isLeader && ($validated['visibility'] ?? '') === 'leaders_only') {
            return response()->json([
                'message' => 'The given data was invalid.',
                'errors'  => ['visibility' => ['Members cannot set visibility to leaders_only.']],
            ], 422);
        }

        $prayerRequest = PrayerRequest::create([
            ...$validated,
            'created_by' => $user->id,
            'status'     => $validated['status'] ?? 'active',
        ]);

        return response()->json($prayerRequest->load('creator:id,name'), 201);
    }

    public function update(PrayerRequestRequest $request, PrayerRequest $prayerRequest): JsonResponse
    {
        $user = $request->user();
        $isLeader = $user->hasAnyRole(self::LEADER_ROLES);
        $isOwner  = $prayerRequest->created_by === $user->id;

        if (!$isLeader && !$isOwner) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $prayerRequest->update($request->validated());

        return response()->json($prayerRequest->load('creator:id,name'));
    }

    public function destroy(Request $request, PrayerRequest $prayerRequest): JsonResponse
    {
        $user = $request->user();
        $isLeader = $user->hasAnyRole(self::LEADER_ROLES);
        $isOwner  = $prayerRequest->created_by === $user->id;

        if (!$isLeader && !$isOwner) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $prayerRequest->delete();

        return response()->json(['message' => 'Prayer request deleted.']);
    }
}
