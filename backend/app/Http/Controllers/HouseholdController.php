<?php

namespace App\Http\Controllers;

use App\Models\Household;
use App\Models\Member;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HouseholdController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Household::with('members')->withCount('members')->latest();

        if ($request->has('search') && $request->input('search') !== '') {
            $search = $request->input('search');
            $query->where('name', 'like', "%{$search}%")
                ->orWhere('address', 'like', "%{$search}%")
                ->orWhere('phone', 'like', "%{$search}%");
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
            'name' => ['required', 'string', 'max:255'],
            'address' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'notes' => ['nullable', 'string'],
            'member_ids' => ['sometimes', 'array'],
            'member_ids.*' => ['integer', 'exists:members,id'],
        ]);

        $memberIds = $validated['member_ids'] ?? [];
        unset($validated['member_ids']);

        $household = Household::create($validated);

        if ($memberIds !== []) {
            Member::whereIn('id', $memberIds)->update(['household_id' => $household->id]);
        }

        return response()->json($household->load('members')->loadCount('members'), 201);
    }

    public function show(Household $household): JsonResponse
    {
        return response()->json($household->load('members')->loadCount('members'));
    }

    public function update(Request $request, Household $household): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'address' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'notes' => ['nullable', 'string'],
            'member_ids' => ['sometimes', 'array'],
            'member_ids.*' => ['integer', 'exists:members,id'],
        ]);

        $memberIds = $validated['member_ids'] ?? null;
        unset($validated['member_ids']);

        $household->update($validated);

        if (is_array($memberIds)) {
            Member::where('household_id', $household->id)->update(['household_id' => null]);
            Member::whereIn('id', $memberIds)->update(['household_id' => $household->id]);
        }

        return response()->json($household->load('members')->loadCount('members'));
    }

    public function destroy(Household $household): JsonResponse
    {
        Member::where('household_id', $household->id)->update(['household_id' => null]);
        $household->delete();

        return response()->json(['message' => 'Household deleted']);
    }
}
