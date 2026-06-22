<?php

namespace App\Http\Controllers;

use App\Models\GivingRecord;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GivingRecordController extends Controller
{
    // ponytail: date-lock — when event_id is set, given_at must match the event date
    private function validateDateLock(int $eventId, string $givenAt): ?JsonResponse
    {
        $event = \App\Models\Event::find($eventId);
        if ($event && $givenAt !== $event->date->toDateString()) {
            return response()->json([
                'message' => 'Given date must match event date.',
                'errors' => ['given_at' => ['Given date must match event date.']],
            ], 422);
        }
        return null;
    }

    // ponytail: when member_id + event_id both set, member must be in event's attendance list
    private function validateAttendee(int $eventId, int $memberId): ?JsonResponse
    {
        $event = \App\Models\Event::find($eventId);
        if ($event && !$event->attendees()->where('member_id', $memberId)->exists()) {
            return response()->json([
                'message' => 'Member must be marked as attending this event before logging giving.',
                'errors' => ['member_id' => ['Member must be an attendee of this event.']],
            ], 422);
        }
        return null;
    }

    public function index(Request $request): JsonResponse
    {
        $query = GivingRecord::with(['member', 'event'])->latest();

        if ($request->has('type') && $request->input('type') !== '') {
            $query->where('type', $request->input('type'));
        }

        if ($request->has('member_id') && $request->input('member_id') !== '') {
            $query->where('member_id', $request->input('member_id'));
        }

        if ($request->has('event_id') && $request->input('event_id') !== '') {
            $query->where('event_id', $request->input('event_id'));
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

        return response()->json($query->get()->map(fn($r) => [
            'id' => $r->id,
            'member_id' => $r->member_id,
            'event_id' => $r->event_id,
            'type' => $r->type,
            'amount' => (float) $r->amount,
            'currency_iso' => $r->currency_iso ?? 'USD',
            'given_at' => $r->given_at->toDateString(),
            'notes' => $r->notes,
            'recorded_by' => $r->recorded_by,
            'member' => $r->member ? ['id' => $r->member->id, 'name' => $r->member->name] : null,
            'event' => $r->event ? ['id' => $r->event->id, 'name' => $r->event->name, 'date' => $r->event->date->toDateString()] : null,
        ]));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'member_id'    => ['nullable', 'exists:members,id'],
            'event_id'     => ['nullable', 'exists:events,id'],
            'type'         => ['required', 'in:tithe,offering,pledge,donation,others'],
            'amount'       => ['required', 'decimal:0,2', 'min:0.01'],
            // ponytail: currency_iso is stored as-entered — no server-side conversion.
            // The frontend sends the ISO of whichever currency the user typed in.
            'currency_iso' => ['required', 'string', 'size:3', 'in:USD,EUR,GBP,SGD,PHP'],
            'given_at'     => ['required', 'date'],
            'notes'        => ['nullable', 'string'],
        ]);

        // ponytail: if event_id is set, given_at must match event date — prevents drift
        if (!empty($validated['event_id'])) {
            $lockError = $this->validateDateLock($validated['event_id'], $validated['given_at']);
            if ($lockError) return $lockError;
        }

        // ponytail: if member_id + event_id both set, member must be an attendee
        if (!empty($validated['event_id']) && !empty($validated['member_id'])) {
            $attendeeError = $this->validateAttendee($validated['event_id'], $validated['member_id']);
            if ($attendeeError) return $attendeeError;
        }

        $validated['recorded_by'] = $request->user()->id;

        $record = GivingRecord::create($validated);

        return response()->json($record->load(['member', 'event']), 201);
    }

    public function update(Request $request, GivingRecord $givingRecord): JsonResponse
    {
        $validated = $request->validate([
            'member_id'    => ['nullable', 'exists:members,id'],
            'event_id'     => ['nullable', 'exists:events,id'],
            'type'         => ['sometimes', 'required', 'in:tithe,offering,pledge,donation,others'],
            'amount'       => ['sometimes', 'required', 'decimal:0,2', 'min:0.01'],
            'currency_iso' => ['sometimes', 'required', 'string', 'size:3', 'in:USD,EUR,GBP,SGD,PHP'],
            'given_at'     => ['sometimes', 'required', 'date'],
            'notes'        => ['nullable', 'string'],
        ]);

        if (!empty($validated['event_id'])) {
            $givenAt = $validated['given_at'] ?? $givingRecord->given_at->toDateString();
            $lockError = $this->validateDateLock($validated['event_id'], $givenAt);
            if ($lockError) return $lockError;
        }

        $memberId = $validated['member_id'] ?? $givingRecord->member_id;
        $eventId = $validated['event_id'] ?? $givingRecord->event_id;
        if ($eventId && $memberId) {
            $attendeeError = $this->validateAttendee($eventId, $memberId);
            if ($attendeeError) return $attendeeError;
        }

        $givingRecord->update($validated);

        return response()->json($givingRecord->load(['member', 'event']));
    }

    public function destroy(GivingRecord $givingRecord): JsonResponse
    {
        $givingRecord->delete();

        return response()->json(['message' => 'Giving record deleted']);
    }
}
