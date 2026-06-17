<?php

namespace App\Http\Controllers;

use App\Models\Member;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MemberController extends Controller
{
    public function index(): JsonResponse
    {
        $members = Member::with('group')->latest()->get();

        return response()->json($members);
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
}
