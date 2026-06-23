<?php

namespace App\Http\Controllers;

use App\Models\Event;
use App\Models\Member;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AttendanceReportController extends Controller
{
    public function eventSummary(Event $event): JsonResponse
    {
        $event->load('attendees.group');

        return response()->json([
            'event' => [
                'id' => $event->id,
                'name' => $event->name,
                'date' => $event->date->toDateString(),
                'type' => $event->type,
            ],
            'attendees_count' => $event->attendees->count(),
            'attendees' => $event->attendees->map(fn (Member $member) => [
                'id' => $member->id,
                'name' => $member->name,
                'status' => $member->status,
                'growth_stage' => $member->growth_stage,
                'group' => $member->group ? ['id' => $member->group->id, 'name' => $member->group->name] : null,
            ]),
        ]);
    }

    public function memberHistory(Member $member): JsonResponse
    {
        return response()->json([
            'member' => ['id' => $member->id, 'name' => $member->name],
            'events' => $member->attendedEvents()
                ->latest('date')
                ->take(25)
                ->get()
                ->map(fn (Event $event) => [
                    'id' => $event->id,
                    'name' => $event->name,
                    'date' => $event->date->toDateString(),
                    'type' => $event->type,
                ]),
        ]);
    }

    public function absentMembers(Request $request): JsonResponse
    {
        $eventType = $request->input('type');
        $eventLimit = (int) $request->input('events', 4);
        $eventLimit = max(1, min($eventLimit, 12));

        $events = Event::query()
            ->when($eventType, fn ($query) => $query->where('type', $eventType))
            ->latest('date')
            ->take($eventLimit)
            ->get();

        $eventIds = $events->pluck('id');

        $members = Member::with(['group', 'leader'])
            ->whereDoesntHave('attendedEvents', fn ($query) => $query->whereIn('events.id', $eventIds))
            ->whereIn('status', ['attendee', 'member'])
            ->orderBy('name')
            ->get();

        return response()->json([
            'events_checked' => $events->map(fn (Event $event) => [
                'id' => $event->id,
                'name' => $event->name,
                'date' => $event->date->toDateString(),
                'type' => $event->type,
            ]),
            'members' => $members->map(fn (Member $member) => [
                'id' => $member->id,
                'name' => $member->name,
                'status' => $member->status,
                'growth_stage' => $member->growth_stage,
                'group' => $member->group ? ['id' => $member->group->id, 'name' => $member->group->name] : null,
                'leader' => $member->leader ? ['id' => $member->leader->id, 'name' => $member->leader->name] : null,
            ]),
        ]);
    }
}
