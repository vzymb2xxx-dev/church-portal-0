<?php

namespace App\Http\Controllers;

use App\Models\GivingRecord;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GivingRecordController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = GivingRecord::with('member')->latest();

        if ($request->has('type') && $request->input('type') !== '') {
            $query->where('type', $request->input('type'));
        }

        if ($request->has('member_id') && $request->input('member_id') !== '') {
            $query->where('member_id', $request->input('member_id'));
        }

        if ($request->has('search') && $request->input('search') !== '') {
            $search = $request->input('search');
            $query->whereHas('member', fn($q) => $q->where('name', 'like', "%{$search}%"));
        }

        if ($request->has('from') && $request->input('from') !== '') {
            $query->where('given_at', '>=', $request->input('from'));
        }

        if ($request->has('to') && $request->input('to') !== '') {
            $query->where('given_at', '<=', $request->input('to'));
        }

        return response()->json($query->get());
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'member_id' => ['nullable', 'exists:members,id'],
            'type' => ['required', 'in:tithe,offering'],
            'amount' => ['required', 'decimal:0,2', 'min:0.01'],
            'given_at' => ['required', 'date'],
            'notes' => ['nullable', 'string'],
        ]);

        $validated['recorded_by'] = $request->user()->id;

        $record = GivingRecord::create($validated);

        return response()->json($record->load('member'), 201);
    }

    public function update(Request $request, GivingRecord $givingRecord): JsonResponse
    {
        $validated = $request->validate([
            'member_id' => ['nullable', 'exists:members,id'],
            'type' => ['sometimes', 'required', 'in:tithe,offering'],
            'amount' => ['sometimes', 'required', 'decimal:0,2', 'min:0.01'],
            'given_at' => ['sometimes', 'required', 'date'],
            'notes' => ['nullable', 'string'],
        ]);

        $givingRecord->update($validated);

        return response()->json($givingRecord->load('member'));
    }

    public function destroy(GivingRecord $givingRecord): JsonResponse
    {
        $givingRecord->delete();

        return response()->json(['message' => 'Giving record deleted']);
    }
}
