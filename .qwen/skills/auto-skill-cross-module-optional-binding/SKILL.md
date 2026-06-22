---
name: cross-module-optional-binding
description: Add a new CRUD module (Event) that optionally links to an existing module (Giving) via nullable FK, then enhance the existing module's form UX (SearchableSelect for linked entity, date lock when linked, attendee-scoped member dropdown). Includes explicit attendance via pivot table with optimistic toggles.
source: auto-skill
extracted_at: '2026-06-22T19:32:46.395Z'
---

# Cross-Module Optional Binding (New Module → Existing Module FK)

When a new module (e.g. Events) links to an existing module (e.g. Giving) via a nullable FK on the *existing* table, you need both the standard CRUD module (covered by `add-crud-module`) AND modifications to the existing module. This skill covers the cross-linking part.

## When This Applies

- Adding a new entity that acts as a grouping/organizing context for existing records
- The FK lives on the *existing* table (nullable), not the new one — e.g. `giving_records.event_id` (not `events.giving_record_id`)
- Linking is **optional** — existing records work without the link; linking adds UX benefits (date lock, scoped dropdown, grouping)
- Attendance may be **explicit** (pivot table) or **implicit** (derived from linked records) — explicit is preferred when the user needs to mark present/absent independently of giving

## Procedure

### 1. New module: follow `add-crud-module` skill

Create the new module (migration, model, controller, routes, API types, page, nav) using the standard CRUD skill. The new module is self-contained first.

### 2. Add nullable FK migration to existing table

Create a separate migration that adds the FK to the *existing* table:

```php
Schema::table('giving_records', function (Blueprint $table) {
    $table->foreignId('event_id')->nullable()->after('member_id')->constrained()->nullOnDelete();
});
```

Key: `nullable()` + `nullOnDelete()` — the link is optional, and deleting the event shouldn't cascade-delete giving records.

### 3. Update existing model

Add `BelongsTo` on the existing model and `HasMany` on the new model:

```php
// GivingRecord.php
public function event(): BelongsTo
{
    return $this->belongsTo(Event::class);
}

// Event.php
public function givingRecords(): HasMany
{
    return $this->hasMany(GivingRecord::class);
}
```

### 4. Update existing controller

**index**: Add `with('event')` to eager loads. Add `event_id` filter param if useful.

**store/update**: Add `'event_id' => ['nullable', 'exists:events,id']` to validation. When `event_id` is set, validate that `given_at` matches the event's date:

```php
if ($validated['event_id']) {
    $event = Event::find($validated['event_id']);
    if ($event && $validated['given_at'] !== $event->date->toDateString()) {
        // ponytail: simple string comparison — dates are ISO strings, no timezone ambiguity for date-only fields
        return response()->json(['message' => 'Given date must match event date'], 422);
    }
}
```

### 5. Update existing frontend API types

Add `event_id` to the existing payload interface and `event: Pick<Event, 'id' | 'name'> | null` to the response interface:

```typescript
export interface GivingRecord {
  // ... existing fields
  event_id: number | null
  event: Pick<Event, 'id' | 'name' | 'date'> | null
}

export interface GivingRecordPayload {
  // ... existing fields
  event_id?: number | null
}
```

Add fetch functions for the new module so the existing form can list events:

```typescript
export async function fetchEvents(token: string, params?: Record<string, string>): Promise<Event[]> {
  // standard CRUD fetch pattern
}
```

### 6. Enhance existing form: optional entity SearchableSelect

Add a SearchableSelect for the linked entity **above** the date field:

```tsx
// Inside GivingForm
const [eventId, setEventId] = useState(record?.event_id ?? null)

// Event selected → lock date to event date, hide quick-picks
const eventSelected = eventId !== null
const selectedEvent = events.find(e => e.id === eventId)

// When event changes, auto-fill date
function handleEventChange(id: number | null) {
  setEventId(id)
  if (id) {
    const ev = events.find(e => e.id === id)
    if (ev) setGivenAt(ev.date)  // date locks to event date
  }
  // If cleared, date stays as-is (user can change freely again)
}
```

Render:

```tsx
<SearchableSelect
  items={events.map(e => ({ id: e.id, name: `${e.name} — ${fmtDate(e.date)}` }))}
  value={eventId}
  onChange={handleEventChange}
  label="Event (optional)"
  inputId="giving-event"
/>
```

### 7. Date lock when event selected

When an event is selected, the date field becomes read-only:

```tsx
<div>
  <label htmlFor="giving-date" ...>Date</label>
  <input
    id="giving-date"
    type="date"
    value={givenAt}
    onChange={(e) => setGivenAt(e.target.value)}
    readOnly={eventSelected}  // ponytail: readOnly over disabled — keeps value visible, prevents change
    className={`... ${eventSelected ? 'bg-surface text-muted' : 'bg-bg text-ink'}`}
    required
  />
  {/* Hide quick-picks when date is locked */}
  {!eventSelected && (
    <div className="mt-1.5 flex gap-1.5">
      {/* Today / Last Sunday pills */}
    </div>
  )}
  {eventSelected && selectedEvent && (
    <p className="mt-1.5 text-xs text-muted">Date locked to {selectedEvent.name}</p>
  )}
</div>
```

### 8. Event badge on existing list

Show the linked entity name as a small badge pill on list rows:

```tsx
{r.event && (
  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium bg-accent-light text-accent-text`}>
    {r.event.name}
  </span>
)}
```

### 9. Explicit attendance via pivot table (preferred)

When the user needs to mark who attended independently of who gave, use a pivot table:

**Migration:**

```php
Schema::create('event_member', function (Blueprint $table) {
    $table->id();
    $table->foreignId('event_id')->constrained()->cascadeOnDelete();
    $table->foreignId('member_id')->constrained()->cascadeOnDelete();
    $table->unique(['event_id', 'member_id']);
    $table->timestamps();
});
```

**Model:**

```php
// Event.php
public function attendees(): BelongsToMany
{
    return $this->belongsToMany(Member::class, 'event_member')->withTimestamps();
}
```

**Controller — syncAttendance endpoint:**

Toggle individual members (not full replacement):

```php
// EventController.php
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
```

**Route:**

```php
Route::post('/events/{event}/attendance', [EventController::class, 'syncAttendance']);
```

**Frontend — optimistic toggle with rollback:**

```tsx
// EventDetailModal
async function toggleAttendance(memberId: number, attending: boolean) {
  const member = members.find(m => m.id === memberId)
  const prevAttendees = attendees
  const prevCount = attendeesCount

  // Optimistic: update local state immediately
  if (attending && member) {
    setAttendees(prev => [...prev, { id: member.id, name: member.name }])
    setAttendeesCount(prev => prev + 1)
  } else {
    setAttendees(prev => prev.filter(a => a.id !== memberId))
    setAttendeesCount(prev => prev - 1)
  }

  try {
    const res = await syncAttendance(token, eventId, memberId, attending)
    setAttendees(res.attendees) // sync with server truth
    setAttendeesCount(res.attendees_count)
  } catch {
    // Rollback on failure
    setAttendees(prevAttendees)
    setAttendeesCount(prevCount)
    onError('Could not update attendance')
  }
}
```

Key: **optimistic update, rollback on failure** — the UI responds instantly. No disabling, no per-toggle loading states. On failure, state reverts to server truth and a toast fires.

**Attendance toggle buttons — accessible markup:**

```tsx
<button
  type="button"
  onClick={() => toggleAttendance(m.id, !attendedIds.has(m.id))}
  aria-pressed={attendedIds.has(m.id)}
  aria-label={`${m.name} — ${attendedIds.has(m.id) ? 'attending' : 'not attending'}`}
  className={...}
>
  {/* Visual check indicator */}
  <span className={attendedIds.has(m.id) ? 'border-primary bg-primary' : 'border-input-border'}>
    {attendedIds.has(m.id) && <Check size={10} className="text-bg" />}
  </span>
  {/* Name with overflow protection */}
  <span className="min-w-0 truncate">{m.name}</span>
</button>
```

Required attributes: `aria-pressed` for state, descriptive `aria-label`, `min-w-0 truncate` on the name span for overflow.

**Search filter in attendance list (for >8 members):**

```tsx
{members.length > 8 && (
  <div className="mb-2 relative">
    <input id="attendance-search" type="search" placeholder="Find a member…"
      value={attendanceSearch} onChange={(e) => setAttendanceSearch(e.target.value)} ... />
  </div>
)}
const filteredMembers = attendanceSearch
  ? members.filter(m => m.name.toLowerCase().includes(attendanceSearch.toLowerCase()))
  : members
```

Show search only when member count exceeds a threshold (8 is a good cutoff — the list fits in a `max-h-[12rem]` scrollable container without search for ≤8).

**Empty states:**

```tsx
{filteredMembers.length === 0 ? (
  <p className="px-3 py-4 text-sm text-muted text-center">
    {members.length === 0 ? 'No members to mark' : 'No members match your search'}
  </p>
) : filteredMembers.map(m => (...))}
```

### 10. Post-create flow: auto-open detail modal for attendance

After creating an event, immediately open the detail modal so the user can log attendance:

```tsx
// EventsPage handleSave
if (!editing) {
  const created = await createEvent(token, payload)
  toast('Event created — log attendance now')
  setDetailId(created.id) // auto-open detail modal
  setShowForm(false)
  setEditing(null)
  load()
  return
}
```

### 11. Giving form: attendee-scoped member dropdown

When an event is selected in the giving form, filter the member dropdown to only show attendees:

```tsx
// GivingForm
const [attendeeIds, setAttendeeIds] = useState<Set<number> | null>(null)

useEffect(() => {
  attendeeAbortRef.current?.abort()
  if (eventId) {
    const ac = new AbortController()
    attendeeAbortRef.current = ac
    fetchEvent(token, eventId).then(d => {
      if (!ac.signal.aborted) setAttendeeIds(new Set(d.attendees.map(a => a.id)))
    }).catch(() => { if (!ac.signal.aborted) setAttendeeIds(null) })
  } else {
    setAttendeeIds(null)
  }
  return () => attendeeAbortRef.current?.abort()
}, [eventId, token])

const filteredMembers = attendeeIds
  ? members.filter(m => attendeeIds.has(m.id))
  : members
```

Key: **AbortController** — prevents stale responses from overwriting state when the user rapidly switches events. On error, fall back to showing all members (`null`).

Hints below the dropdown:

```tsx
{attendeeIds && filteredMembers.length === 0 && (
  <p className="mt-1 text-xs text-muted">No attendees yet — mark attendance in Events first</p>
)}
{attendeeIds && filteredMembers.length > 0 && (
  <p className="mt-1 text-xs text-muted">Attendees only</p>
)}
```

### 12. Backend: validate member is attendee when giving tagged to event

When both `member_id` and `event_id` are provided on a giving record, the backend must verify the member is in the event's attendance list:

```php
// GivingRecordController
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

// In store() and update()
if (!empty($validated['event_id']) && !empty($validated['member_id'])) {
    $attendeeError = $this->validateAttendee($validated['event_id'], $validated['member_id']);
    if ($attendeeError) return $attendeeError;
}
```

This prevents data integrity issues: a non-attendee can't have giving tagged to an event. The frontend filter makes this unlikely, but the backend is the trust boundary.

## Checklist

- [ ] New CRUD module created (follow `add-crud-module` skill)
- [ ] Nullable FK migration on existing table
- [ ] Existing model: BelongsTo + new model: HasMany
- [ ] Attendance pivot table migration + BelongsToMany relationship on new model
- [ ] syncAttendance endpoint (toggle per member, not full replacement)
- [ ] Existing controller: validation + date-match + attendee validation for linked records
- [ ] Frontend API types updated (event_id, event relation on existing type; EventDetail with attendees)
- [ ] Existing form: SearchableSelect for new entity + date lock logic + attendee-scoped member dropdown with AbortController
- [ ] Existing list: entity badge on linked records
- [ ] New entity detail modal: attendance toggles (optimistic + rollback + aria-pressed + search filter + empty states) + linked giving records with correct type badge colors
- [ ] Post-create flow: auto-open detail modal for attendance logging
- [ ] Backend: attendee validation when member_id + event_id both set on giving records
- [ ] `npx tsc -b --noEmit` passes clean
- [ ] `php artisan migrate` runs clean

## Pitfall: Phantom model references

When inheriting a partially-implemented module, check that **every model the controller imports actually exists**. A common failure mode: the original plan included a separate table (e.g. Attendance), but the design was later changed to use implicit/derived data. The controller may still `use App\Models\Attendance;` and call `Attendance::create()`, but the model file and migration never got created — so every API call crashes.

Fix: remove the phantom import and all references. Replace with the implicit derivation (e.g. `$event->givingRecords->whereNotNull('member_id')->unique('member_id')`). Also remove the phantom route (e.g. `syncAttendance`) and any phantom relationships on the model (e.g. `attendances(): HasMany`).

## Pitfall: DB field invisible to API

When a migration adds a column (e.g. `type` with a default), the field may exist in the DB but be invisible to the frontend because:
1. It's not in the model's `$fillable` — so `create()`/`update()` silently ignore it
2. It's not in the controller's `validate()` rules — so the API rejects it on store/update
3. It's not in the controller's response JSON mapping — so `index`/`show` never return it

All three must be wired for the field to work end-to-end.

## What NOT to add

- No separate Attendance table when attendance is implicit (derived from linked records). Add only when explicit present/absent tracking is requested.
- No member dropdown filtering to "attendees" when attendance is implicit — you can't filter to attendees before they've given (retroactive data).
- No cascade delete on the FK — `nullOnDelete()` preserves giving records when an event is deleted.
- No event-first required flow unless explicitly requested — optional tag keeps the existing workflow intact.
