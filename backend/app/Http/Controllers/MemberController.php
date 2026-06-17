<?php

namespace App\Http\Controllers;

use App\Models\Member;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MemberController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Member::with('group')->latest();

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
            'growth_stage' => ['required', 'in:new,connected,growing,serving,leader_ready'],
            'notes' => ['nullable', 'string'],
        ]);

        $member = Member::create($validated);

        return response()->json($member->load('group'), 201);
    }

    public function show(Member $member): JsonResponse
    {
        return response()->json($member->load('group'));
    }

    public function update(Request $request, Member $member): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'phone' => ['sometimes', 'required', 'string', 'max:50'],
            'email' => ['nullable', 'email', 'max:255'],
            'status' => ['sometimes', 'required', 'in:visitor,attendee,member'],
            'group_id' => ['nullable', 'exists:groups,id'],
            'growth_stage' => ['sometimes', 'required', 'in:new,connected,growing,serving,leader_ready'],
            'notes' => ['nullable', 'string'],
        ]);

        $member->update($validated);

        return response()->json($member->load('group'));
    }

    public function destroy(Member $member): JsonResponse
    {
        $member->delete();

        return response()->json(['message' => 'Member deleted']);
    }
}
