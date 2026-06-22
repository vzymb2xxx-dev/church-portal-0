<?php

namespace App\Http\Controllers;

use App\Models\Event;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EventController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Event::withCount('attendees')->withSum('givingRecords as total_giving', 'amount')->latest('date');

        if ($request->has('search') && $request->input('search') !== '') {
            $query->where('name', 'like', '%' . $request->input('search') . '%');
        }

        if ($request->has('type') && $request->input('type') !== '') {
            $query->where('type', $request->input('type'));
        }

        if ($request->has('from') && $request->input('from') !== '') {
            $query->where('date', '>=', $request->input('from'));
        }

        if ($request->has('to') && $request->input('to') !== '') {
            $query->where('date', '<=', $request->input('to'));
        }

        return response()->json($query->get()->map(fn($event) => [
            'id' => $event->id,
            'name' => $event->name,
            'date' => $event->date->toDateString(),
            'type' => $event->type,
            'notes' => $event->notes,
            'attendees_count' => $event->attendees_count,
            'total_giving' => (float) $event->total_giving,
            'givers_count' => $event->givingRecords()->whereNotNull('member_id')->count(),
            'created_at' => $event->created_at,
        ]));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'date' => ['required', 'date'],
            'type' => ['sometimes', 'string', 'in:worship,cell_group,retreat,prayer,seminar,other'],
            'notes' => ['nullable', 'string'],
        ]);

        $validated['created_by'] = $request->user()->id;

        $event = Event::create($validated);

        return response()->json($event, 201);
    }

    public function show(Event $event): JsonResponse
    {
        $event->load(['attendees', 'givingRecords.member']);

        return response()->json([
            'id' => $event->id,
            'name' => $event->name,
            'date' => $event->date->toDateString(),
            'type' => $event->type,
            'notes' => $event->notes,
            'attendees' => $event->attendees->map(fn($m) => ['id' => $m->id, 'name' => $m->name]),
            'giving_records' => $event->givingRecords->map(fn($r) => [
                'id' => $r->id,
                'member_id' => $r->member_id,
                'type' => $r->type,
                'amount' => (float) $r->amount,
                'given_at' => $r->given_at->toDateString(),
                'notes' => $r->notes,
                'member' => $r->member ? ['id' => $r->member->id, 'name' => $r->member->name] : null,
            ]),
            'attendees_count' => $event->attendees->count(),
            'givers_count' => $event->givingRecords->whereNotNull('member_id')->count(),
            'total_giving' => $event->givingRecords->sum(fn($r) => (float) $r->amount),
        ]);
    }

    public function update(Request $request, Event $event): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'date' => ['sometimes', 'required', 'date'],
            'type' => ['sometimes', 'string', 'in:worship,cell_group,retreat,prayer,seminar,other'],
            'notes' => ['nullable', 'string'],
        ]);

        $event->update($validated);

        return response()->json($event);
    }

    public function destroy(Event $event): JsonResponse
    {
        $event->delete();

        return response()->json(['message' => 'Event deleted']);
    }

    // ponytail: sync attendance — toggle individual members, not full replacement
    public function syncAttendance(Request $request, Event $event): JsonResponse
    {
        $validated = $request->validate([
            'member_id' => ['required', 'exists:members,id'],
            'attending' => ['required', 'boolean'],
        ]);

        if ($validated['attending']) {
            $event->attendees()->syncWithoutDetaching([$validated['member_id']]);
        } else {
            $event->attendees()->detach([$validated['member_id']]);
        }

        return response()->json([
            'attendees' => $event->attendees->map(fn($m) => ['id' => $m->id, 'name' => $m->name]),
            'attendees_count' => $event->attendees->count(),
        ]);
    }
}
