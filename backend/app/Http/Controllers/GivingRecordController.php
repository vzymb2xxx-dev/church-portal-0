<?php

namespace App\Http\Controllers;

use App\Models\Event;
use App\Models\GivingRecord;
use App\Models\Notification;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class GivingRecordController extends Controller
{
    // ponytail: date-lock — when event_id is set, given_at must match the event date
    private function validateDateLock(int $eventId, string $givenAt): ?JsonResponse
    {
        $event = Event::find($eventId);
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
        $event = Event::find($eventId);
        if ($event && ! $event->attendees()->where('member_id', $memberId)->exists()) {
            return response()->json([
                'message' => 'Member must be marked as attending this event before logging giving.',
                'errors' => ['member_id' => ['Member must be an attendee of this event.']],
            ], 422);
        }

        return null;
    }

    public function index(Request $request): JsonResponse
    {
        $this->authorize('viewAny', GivingRecord::class);

        $query = GivingRecord::with(['member', 'event', 'fund', 'group'])->latest();
        $user = $request->user();

        if (! $user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff'])) {
            // ponytail: leaders see own pending/rejected + all approved — no separate "mine" endpoint
            $query->where(function ($q) use ($user) {
                $q->where('status', 'approved')
                    ->orWhere(function ($q2) use ($user) {
                        $q2->where('recorded_by', $user->id)
                            ->whereIn('status', ['pending', 'rejected']);
                    });
            });
        }

        if ($request->has('type') && $request->input('type') !== '') {
            $query->where('type', $request->input('type'));
        }

        if ($request->has('status') && $request->input('status') !== '') {
            $query->where('status', $request->input('status'));
        }

        if ($request->has('member_id') && $request->input('member_id') !== '') {
            $query->where('member_id', $request->input('member_id'));
        }

        if ($request->has('event_id') && $request->input('event_id') !== '') {
            $query->where('event_id', $request->input('event_id'));
        }

        if ($request->has('search') && $request->input('search') !== '') {
            $search = $request->input('search');
            $query->whereHas('member', fn ($q) => $q->where('name', 'like', "%{$search}%"));
        }

        if ($request->has('from') && $request->input('from') !== '') {
            $query->where('given_at', '>=', $request->input('from'));
        }

        if ($request->has('to') && $request->input('to') !== '') {
            $query->where('given_at', '<=', $request->input('to'));
        }

        $perPage = min($request->integer('per_page', 50), 200);
        $page = $query->paginate($perPage);

        return response()->json([
            'data' => $page->getCollection()->map(fn ($r) => [
                'id' => $r->id,
                'member_id' => $r->member_id,
                'event_id' => $r->event_id,
                'type' => $r->type,
                'amount' => (float) $r->amount,
                'currency_iso' => $r->currency_iso ?? 'USD',
                'given_at' => $r->given_at->toDateString(),
                'notes' => $r->notes,
                'recorded_by' => $r->recorded_by,
                'status' => $r->status,
                'approved_by' => $r->approved_by,
                'approved_at' => $r->approved_at?->toIso8601String(),
                'rejection_reason' => $r->rejection_reason,
                'member' => $r->member ? ['id' => $r->member->id, 'name' => $r->member->name] : null,
                'event' => $r->event ? ['id' => $r->event->id, 'name' => $r->event->name, 'date' => $r->event->date->toDateString()] : null,
                'fund' => $r->fund ? ['id' => $r->fund->id, 'name' => $r->fund->name] : null,
                'group' => $r->group ? ['id' => $r->group->id, 'name' => $r->group->name] : null,
            ]),
            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'total' => $page->total(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $this->authorize('create', GivingRecord::class);

        $validated = $request->validate([
            'member_id' => ['nullable', 'exists:members,id'],
            'group_id' => ['nullable', 'exists:groups,id'],
            'event_id' => ['nullable', 'exists:events,id'],
            'fund_id' => ['nullable', 'exists:funds,id'],
            'type' => ['required', 'in:tithe,offering,pledge,donation,others'],
            'amount' => ['required', 'decimal:0,2', 'min:0.01'],
            // ponytail: currency_iso is stored as-entered — no server-side conversion.
            // The frontend sends the ISO of whichever currency the user typed in.
            'currency_iso' => ['required', 'string', 'size:3', 'in:USD,EUR,GBP,SGD,PHP'],
            'given_at' => ['required', 'date'],
            'notes' => ['nullable', 'string'],
        ]);

        // ponytail: if event_id is set, given_at must match event date — prevents drift
        if (! empty($validated['event_id'])) {
            $lockError = $this->validateDateLock($validated['event_id'], $validated['given_at']);
            if ($lockError) {
                return $lockError;
            }
        }

        // ponytail: if member_id + event_id both set, member must be an attendee
        if (! empty($validated['event_id']) && ! empty($validated['member_id'])) {
            $attendeeError = $this->validateAttendee($validated['event_id'], $validated['member_id']);
            if ($attendeeError) {
                return $attendeeError;
            }
        }

        $validated['recorded_by'] = $request->user()->id;

        $user = $request->user();
        $autoApprove = $user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff']);

        $validated['status'] = $autoApprove ? 'approved' : 'pending';
        if ($autoApprove) {
            $validated['approved_by'] = $user->id;
            $validated['approved_at'] = now();
        }

        $record = GivingRecord::create($validated);

        // Notify finance staff when a leader submits a pending record
        if (! $autoApprove) {
            $financeUsers = User::whereIn('role', ['super_admin', 'head_pastor', 'finance_staff'])->get();
            foreach ($financeUsers as $financeUser) {
                Notification::create([
                    'user_id' => $financeUser->id,
                    'type' => 'giving_pending',
                    'title' => 'Giving record pending approval',
                    'body' => "{$user->name} submitted a {$validated['type']} of {$validated['currency_iso']} {$validated['amount']}.",
                    'data' => ['giving_record_id' => $record->id],
                ]);
            }
        }

        return response()->json($record->load(['member', 'event', 'fund', 'group']), 201);
    }

    public function update(Request $request, GivingRecord $givingRecord): JsonResponse
    {
        $user = $request->user();

        // ponytail: leaders can only edit own pending/rejected; approvers can edit any
        if (! $user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff'])) {
            abort_unless(
                $givingRecord->recorded_by === $user->id
                    && in_array($givingRecord->status, ['pending', 'rejected']),
                403
            );
            // editing a rejected record resets to pending
            $givingRecord->status = 'pending';
            $givingRecord->rejection_reason = null;
        }

        $validated = $request->validate([
            'member_id' => ['nullable', 'exists:members,id'],
            'group_id' => ['nullable', 'exists:groups,id'],
            'event_id' => ['nullable', 'exists:events,id'],
            'fund_id' => ['nullable', 'exists:funds,id'],
            'type' => ['sometimes', 'required', 'in:tithe,offering,pledge,donation,others'],
            'amount' => ['sometimes', 'required', 'decimal:0,2', 'min:0.01'],
            'currency_iso' => ['sometimes', 'required', 'string', 'size:3', 'in:USD,EUR,GBP,SGD,PHP'],
            'given_at' => ['sometimes', 'required', 'date'],
            'notes' => ['nullable', 'string'],
        ]);

        if (! empty($validated['event_id'])) {
            $givenAt = $validated['given_at'] ?? $givingRecord->given_at->toDateString();
            $lockError = $this->validateDateLock($validated['event_id'], $givenAt);
            if ($lockError) {
                return $lockError;
            }
        }

        $memberId = $validated['member_id'] ?? $givingRecord->member_id;
        $eventId = $validated['event_id'] ?? $givingRecord->event_id;
        if ($eventId && $memberId) {
            $attendeeError = $this->validateAttendee($eventId, $memberId);
            if ($attendeeError) {
                return $attendeeError;
            }
        }

        $givingRecord->update($validated);

        return response()->json($givingRecord->load(['member', 'event', 'fund', 'group']));
    }

    // ponytail: where('status','pending')->firstOrFail() prevents double-approve race — no version column needed
    public function approve(GivingRecord $givingRecord): JsonResponse
    {
        $this->authorize('approve', $givingRecord);

        $record = GivingRecord::where('id', $givingRecord->id)
            ->where('status', 'pending')
            ->firstOrFail();

        $record->update([
            'status' => 'approved',
            'approved_by' => auth()->id(),
            'approved_at' => now(),
        ]);

        if ($record->recorded_by && $record->recorded_by !== auth()->id()) {
            Notification::create([
                'user_id' => $record->recorded_by,
                'type' => 'giving_approved',
                'title' => 'Giving record approved',
                'body' => "Your {$record->type} of {$record->currency_iso} {$record->amount} has been approved.",
                'data' => ['giving_record_id' => $record->id],
            ]);
        }

        return response()->json($record->load(['member', 'event', 'fund', 'group']));
    }

    public function reject(Request $request, GivingRecord $givingRecord): JsonResponse
    {
        $this->authorize('reject', $givingRecord);

        $data = $request->validate(['rejection_reason' => ['required', 'string']]);

        $record = GivingRecord::where('id', $givingRecord->id)
            ->where('status', 'pending')
            ->firstOrFail();

        $record->update([
            'status' => 'rejected',
            'rejection_reason' => $data['rejection_reason'],
        ]);

        if ($record->recorded_by && $record->recorded_by !== auth()->id()) {
            Notification::create([
                'user_id' => $record->recorded_by,
                'type' => 'giving_rejected',
                'title' => 'Giving record rejected',
                'body' => "Your {$record->type} of {$record->currency_iso} {$record->amount} was rejected: {$data['rejection_reason']}",
                'data' => ['giving_record_id' => $record->id],
            ]);
        }

        return response()->json($record->load(['member', 'event', 'fund', 'group']));
    }

    public function destroy(GivingRecord $givingRecord): JsonResponse
    {
        $this->authorize('delete', $givingRecord);

        $givingRecord->delete();

        return response()->json(['message' => 'Giving record deleted']);
    }
}
