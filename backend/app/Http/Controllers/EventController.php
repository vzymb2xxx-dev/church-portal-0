<?php

namespace App\Http\Controllers;

use App\Models\Event;
use App\Models\GivingRecord;
use App\Models\Member;
use App\Models\Setting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class EventController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Event::withCount('attendees')->latest('date');

        if ($request->user()?->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff'])) {
            // ponytail: sum only records in the church's default currency — cross-currency sums are meaningless
            $defaultCurrency = Setting::get('default_currency', 'USD');
            $query->withSum(['givingRecords as total_giving' => fn($q) => $q->where('currency_iso', $defaultCurrency)], 'amount');
        }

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

        $perPage = min($request->integer('per_page', 50), 200);
        $page = $query->paginate($perPage);

        return response()->json([
            'data' => $page->getCollection()->map(fn (Event $event) => [
                'id' => $event->id,
                'name' => $event->name,
                'date' => $event->date->toDateString(),
                'type' => $event->type,
                'notes' => $event->notes,
                'attendees_count' => $event->attendees_count,
                'total_giving' => $request->user()?->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff']) ? (float) $event->total_giving : null,
                'givers_count' => $request->user()?->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff']) ? $event->givingRecords()->whereNotNull('member_id')->count() : null,
                'created_at' => $event->created_at,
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
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'date' => ['required', 'date'],
            'type' => ['sometimes', 'string', 'in:worship,cell_group,encounter,outreach,retreat,prayer,seminar,other'],
            'notes' => ['nullable', 'string'],
        ]);

        $validated['created_by'] = $request->user()->id;

        $event = Event::create($validated);

        return response()->json($event, 201);
    }

    public function show(Event $event): JsonResponse
    {
        $event->load(['attendees']);

        if (request()->user()?->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff'])) {
            $event->load(['givingRecords.member']);
        }

        return response()->json([
            'id' => $event->id,
            'name' => $event->name,
            'date' => $event->date->toDateString(),
            'type' => $event->type,
            'notes' => $event->notes,
            'attendees' => $event->attendees->map(fn (Member $m) => ['id' => $m->id, 'name' => $m->name]),
            'giving_records' => request()->user()?->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff']) ? $event->givingRecords->map(fn (GivingRecord $r) => [
                'id' => $r->id,
                'member_id' => $r->member_id,
                'type' => $r->type,
                'amount' => (float) $r->amount,
                'currency_iso' => $r->currency_iso ?? 'USD',
                'given_at' => $r->given_at->toDateString(),
                'notes' => $r->notes,
                'member' => $r->member ? ['id' => $r->member->id, 'name' => $r->member->name] : null,
            ]) : [],
            'attendees_count' => $event->attendees->count(),
            'givers_count' => request()->user()?->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff']) ? $event->givingRecords->whereNotNull('member_id')->count() : null,
            'giving_totals' => request()->user()?->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff']) ? $event->givingRecords->groupBy('currency_iso')->map(fn($group) => (float) $group->sum('amount'))->toArray() : null,
        ]);
    }

    public function update(Request $request, Event $event): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'date' => ['sometimes', 'required', 'date'],
            'type' => ['sometimes', 'string', 'in:worship,cell_group,encounter,outreach,retreat,prayer,seminar,other'],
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
            'attendees' => $event->attendees->map(fn (Member $m) => ['id' => $m->id, 'name' => $m->name]),
            'attendees_count' => $event->attendees->count(),
        ]);
    }
}
