<?php

namespace App\Http\Controllers;

use App\Models\ServiceAssignment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ServiceAssignmentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = ServiceAssignment::with(['member', 'event', 'ministry'])
            ->latest();

        if ($request->has('event_id') && $request->input('event_id') !== '') {
            $query->where('event_id', $request->input('event_id'));
        }

        if ($request->has('ministry_id') && $request->input('ministry_id') !== '') {
            $query->where('ministry_id', $request->input('ministry_id'));
        }

        if ($request->has('status') && $request->input('status') !== '') {
            $query->where('status', $request->input('status'));
        }

        if ($request->has('from') && $request->input('from') !== '') {
            $query->whereHas('event', fn ($q) => $q->where('date', '>=', $request->input('from')));
        }

        if ($request->has('to') && $request->input('to') !== '') {
            $query->whereHas('event', fn ($q) => $q->where('date', '<=', $request->input('to')));
        }

        $perPage = min($request->integer('per_page', 50), 200);
        $page = $query->paginate($perPage);

        return response()->json([
            'data' => $page->getCollection()->map(fn (ServiceAssignment $a) => $this->format($a)),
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
            'event_id' => ['nullable', 'exists:events,id'],
            'ministry_id' => ['nullable', 'exists:ministries,id'],
            'member_id' => ['required', 'exists:members,id'],
            'role' => ['sometimes', 'string', 'max:255'],
            'status' => ['sometimes', 'string', 'in:assigned,confirmed,declined'],
            'notes' => ['nullable', 'string'],
        ]);

        $validated['created_by'] = $request->user()->id;

        $assignment = ServiceAssignment::create($validated);
        $assignment->load(['member', 'event', 'ministry']);

        return response()->json($this->format($assignment), 201);
    }

    public function update(Request $request, ServiceAssignment $assignment): JsonResponse
    {
        $validated = $request->validate([
            'event_id' => ['nullable', 'exists:events,id'],
            'ministry_id' => ['nullable', 'exists:ministries,id'],
            'member_id' => ['sometimes', 'exists:members,id'],
            'role' => ['sometimes', 'string', 'max:255'],
            'status' => ['sometimes', 'string', 'in:assigned,confirmed,declined'],
            'notes' => ['nullable', 'string'],
        ]);

        $assignment->update($validated);
        $assignment->load(['member', 'event', 'ministry']);

        return response()->json($this->format($assignment));
    }

    public function destroy(ServiceAssignment $assignment): JsonResponse
    {
        $assignment->delete();

        return response()->json(['message' => 'Assignment deleted']);
    }

    private function format(ServiceAssignment $a): array
    {
        return [
            'id' => $a->id,
            'event_id' => $a->event_id,
            'ministry_id' => $a->ministry_id,
            'member_id' => $a->member_id,
            'role' => $a->role,
            'status' => $a->status,
            'notes' => $a->notes,
            'member' => $a->member ? ['id' => $a->member->id, 'name' => $a->member->name, 'phone' => $a->member->phone] : null,
            'event' => $a->event ? ['id' => $a->event->id, 'name' => $a->event->name, 'date' => $a->event->date->toDateString()] : null,
            'ministry' => $a->ministry ? ['id' => $a->ministry->id, 'name' => $a->ministry->name] : null,
            'created_at' => $a->created_at,
        ];
    }
}
