---
name: progress-tracking-grid
description: Add a non-CRUD module for tracking per-member completion of steps/lessons/milestones — matrix grid UI (members × items, click-to-toggle cells), toggle endpoint for pivot data with audit fields, a report endpoint that categorizes members into computed tiers, and an optional CRUD extension for managing the lesson catalog from the UI when users need it. Extends beyond add-crud-module for progress-matrix and report-screen patterns.
source: auto-skill
extracted_at: '2026-06-30T01:55:00.000Z'
---

# Progress-Tracking Grid Module (Non-CRUD Pattern)

## When This Applies

- You need to track completion of structured steps/lessons/milestones across many members (not a standard CRUD list)
- The UI is a matrix: rows = members, columns = lesson/milestone items, cells = click-to-toggle completion state
- You also need a report screen that categorizes existing members into computed tiers based on business rules
- The controller is NOT a standard `apiResource` — it has monitoring, toggle, and report endpoints
- Common in discipleship/training/onboarding tracking systems

## How This Differs from `add-crud-module`

| Aspect | Standard CRUD | Progress-Tracking Grid |
|--------|--------------|------------------------|
| Controller | `apiResource` (index/store/show/update/destroy) | Custom endpoints (monitoring/toggle/report) |
| UI | List + FormModal | Matrix grid + report columns |
| Data model | Entity table | Items table + pivot with audit data |
| Primary action | Create/Edit/Delete | Toggle cell completion |

## Procedure

### 1. Migration: items table + pivot with audit fields

```php
Schema::create('lessons', function (Blueprint $table) {
    $table->id();
    $table->string('name');
    $table->string('track'); // follow_up | nlj | milestone — string, not enum
    $table->integer('sort_order');
    $table->timestamps();
});

Schema::create('lesson_member', function (Blueprint $table) {
    $table->id();
    $table->foreignId('lesson_id')->constrained()->cascadeOnDelete();
    $table->foreignId('member_id')->constrained()->cascadeOnDelete();
    $table->date('completed_at')->nullable();
    $table->foreignId('completed_by')->nullable()->constrained('users')->nullOnDelete();
    $table->unique(['lesson_id', 'member_id']);
    $table->timestamps();
});
```

Key: the pivot has **audit data** (`completed_at`, `completed_by`) — not just the bare FK pair. The `unique` constraint prevents duplicate completions.

Also add any scalar fields to the existing entity (e.g. `members.evangelism_date`, `members.church_role`):

```php
Schema::table('members', function (Blueprint $table) {
    $table->date('evangelism_date')->nullable()->after('notes');
    $table->string('church_role')->nullable()->after('growth_stage');
});
```

### 2. Models: Item model + pivot relationship

```php
// Lesson.php
class Lesson extends Model
{
    protected $fillable = ['name', 'track', 'sort_order'];

    public function members(): BelongsToMany
    {
        return $this->belongsToMany(Member::class, 'lesson_member')
            ->withPivot(['completed_at', 'completed_by'])
            ->withTimestamps();
    }
}

// Member.php — add relationship
public function lessons(): BelongsToMany
{
    return $this->belongsToMany(Lesson::class, 'lesson_member')
            ->withPivot(['completed_at', 'completed_by'])
            ->withTimestamps();
}
```

Don't forget: add `BelongsToMany` to imports, add new fillable fields + `$casts` for date fields.

### 3. Controller: three non-CRUD endpoints

```php
class DiscipleshipController extends Controller
{
    // GET /api/discipleship/monitoring
    // Returns lessons grouped by track + members with their completed lesson IDs
    public function monitoring(Request $request): JsonResponse
    {
        $lessons = Lesson::orderBy('track')->orderBy('sort_order')->get()->groupBy('track');

        $query = Member::with(['group:id,name', 'leader:id,name'])
            ->select(['id', 'name', 'phone', 'status', 'growth_stage', 'church_role', 'evangelism_date', 'group_id', 'leader_id']);

        // Optional group_id filter
        if ($request->has('group_id') && $request->input('group_id') !== '') {
            $query->where('group_id', $request->input('group_id'));
        }

        // Optional search
        if ($request->has('search') && $request->input('search') !== '') {
            $query->where('name', 'like', "%{$request->input('search')}%");
        }

        $members = $query->orderBy('name')->get();

        // Eager-load completed lessons as a simple map (single query, not per-member N+1)
        $completedByMember = \DB::table('lesson_member')
            ->whereIn('member_id', $members->pluck('id'))
            ->get()
            ->groupBy('member_id')
            ->map(fn ($rows) => $rows->pluck('lesson_id')->toArray());

        return response()->json([
            'lessons' => $lessons,
            'members' => $members->map(fn (Member $member) => [
                'id' => $member->id,
                'name' => $member->name,
                // ... other fields
                'completed_lessons' => $completedByMember[$member->id] ?? [],
            ]),
        ]);
    }

    // POST /api/discipleship/lessons/{lesson}/toggle
    // Toggles a single lesson completion for a member
    public function toggleLesson(Request $request, Lesson $lesson): JsonResponse
    {
        $validated = $request->validate([
            'member_id' => ['required', 'exists:members,id'],
        ]);

        $member = Member::find($validated['member_id']);
        $existing = $member->lessons()->where('lesson_id', $lesson->id)->first();

        if ($existing) {
            $member->lessons()->detach($lesson->id);
            return response()->json(['completed' => false, 'lesson_id' => $lesson->id, 'member_id' => $member->id]);
        }

        $member->lessons()->attach($lesson->id, [
            'completed_at' => now()->toDateString(),
            'completed_by' => $request->user()->id,
        ]);

        return response()->json(['completed' => true, 'lesson_id' => $lesson->id, 'member_id' => $member->id], 201);
    }

    // GET /api/discipleship/life-group-report
    // Categorizes members into computed tiers based on business rules
    public function lifeGroupReport(Request $request): JsonResponse
    {
        $query = Member::with(['group:id,name', 'leader:id,name']);

        if ($request->has('group_id') && $request->input('group_id') !== '') {
            $query->where('group_id', $request->input('group_id'));
        }

        $members = $query->orderBy('name')->get();

        // Business rules mapping entity attributes → tier
        $categorize = function (Member $m): string {
            if ($m->status === 'visitor' || $m->growth_stage === 'new') {
                return 'foundational';
            }
            if ($m->status === 'attendee' || $m->growth_stage === 'connected') {
                return 'feasible';
            }
            return 'functional';
        };

        $grouped = ['functional' => [], 'feasible' => [], 'foundational' => []];
        foreach ($members as $member) {
            $tier = $categorize($member);
            $grouped[$tier][] = [/* member payload */];
        }

        return response()->json([
            'tiers' => $grouped,
            'totals' => [
                'functional' => count($grouped['functional']),
                'feasible' => count($grouped['feasible']),
                'foundational' => count($grouped['foundational']),
                'total' => $members->count(),
            ],
        ]);
    }
}
```

### 4. Routes: non-resource endpoints

```php
Route::get('/discipleship/monitoring', [DiscipleshipController::class, 'monitoring']);
Route::post('/discipleship/lessons/{lesson}/toggle', [DiscipleshipController::class, 'toggleLesson']);
Route::get('/discipleship/life-group-report', [DiscipleshipController::class, 'lifeGroupReport']);
```

### 5. Frontend: matrix grid UI

The monitoring sheet is a table where:
- Rows = members (with sticky left column for name)
- Columns = lessons grouped by track (Follow-Up L1-L8, NLJ L1-L8, Milestones)
- Cells = clickable buttons that toggle completion

```tsx
function MonitoringSheet({ token }: { token: string }) {
  const [data, setData] = useState<MonitoringData | null>(null)
  const [toggling, setToggling] = useState<string | null>(null)

  // load() pattern same as other pages (useCallback + useEffect)

  async function handleToggle(lessonId: number, memberId: number) {
    const key = `${lessonId}-${memberId}`
    setToggling(key)
    try {
      const result = await toggleLesson(token, lessonId, memberId)
      // Optimistic update: add/remove lesson ID from member's completed_lessons
      setData(prev => prev ? {
        ...prev,
        members: prev.members.map(m =>
          m.id === memberId
            ? {
                ...m,
                completed_lessons: result.completed
                  ? [...m.completed_lessons, lessonId]
                  : m.completed_lessons.filter(id => id !== lessonId),
              }
            : m
        ),
      } : prev)
    } catch {
      setError('Failed to toggle lesson.')
    } finally {
      setToggling(null)
    }
  }

  return (
    <table>
      <thead>
        {/* Two-row header: group columns by track with colSpan */}
        <tr>
          <th rowSpan={2}>Name</th>
          <th colSpan={followUpLessons.length}>Follow-Up</th>
          <th colSpan={nljLessons.length}>New Life Journey</th>
          <th colSpan={milestones.length}>Milestones</th>
        </tr>
        <tr>
          {followUpLessons.map(l => <th>L{l.sort_order}</th>)}
          {/* ... */}
        </tr>
      </thead>
      <tbody>
        {members.map(member => (
          <tr key={member.id}>
            <td className="sticky left-0 z-10 bg-surface">{member.name}</td>
            {allLessons.map(lesson => (
              <LessonCell
                key={lesson.id}
                lesson={lesson}
                member={member}
                toggling={toggling}
                onToggle={handleToggle}
                isMilestone={lesson.track === 'milestone'}
              />
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function LessonCell({ lesson, member, toggling, onToggle, isMilestone }) {
  const completed = member.completed_lessons.includes(lesson.id)
  const isToggling = toggling === `${lesson.id}-${member.id}`

  return (
    <td className="px-1 py-1 text-center">
      <button
        onClick={() => onToggle(lesson.id, member.id)}
        disabled={isToggling}
        title={completed ? `${lesson.name} — completed` : `Mark ${lesson.name} as complete`}
        aria-label={completed ? `${lesson.name} completed` : `Mark ${lesson.name} as complete`}
        className={`inline-flex h-6 w-6 items-center justify-center rounded text-xs ${
          completed
            ? isMilestone
              ? 'bg-accent-light text-accent-text'  // milestones use accent color
              : 'bg-primary-light text-primary-text' // lessons use primary color
            : 'bg-surface-hover text-transparent hover:bg-surface-divider hover:text-muted'
        }`}
      >
        {completed && <Check size={14} strokeWidth={2} />}
      </button>
    </td>
  )
}
```

Key UI patterns:
- **Sticky name column**: `sticky left-0 z-10 bg-surface` so names stay visible when scrolling horizontally
- **Two-row header**: first row groups by track (colSpan), second row shows individual lesson numbers
- **Milestone vs lesson coloring**: milestones use `accent-light`, lessons use `primary-light` — visual distinction
- **Cell is a button**: `aria-label` describes the action, `title` shows tooltip, `h-6 w-6` touch target
- **Optimistic toggle**: update local state immediately, no full reload needed
- **Toggling state**: track by `${lessonId}-${memberId}` key to show spinner per-cell

### 6. Frontend: report screen (3-tier columns)

```tsx
function LifeGroupReport({ token }: { token: string }) {
  const [data, setData] = useState<LifeGroupReportData | null>(null)

  const tiers = [
    { key: 'functional', label: 'Functional', description: 'Do 2–4 Basic Lifestyle',
      color: 'bg-growth-4 text-growth-4-text', count: data?.totals.functional ?? 0,
      members: data?.tiers.functional ?? [] },
    { key: 'feasible', label: 'Feasible', description: 'Do 1 Basic Lifestyle',
      color: 'bg-growth-2 text-growth-2-text', count: data?.totals.feasible ?? 0,
      members: data?.tiers.feasible ?? [] },
    { key: 'foundational', label: 'Foundational', description: 'Under Follow Up',
      color: 'bg-growth-1 text-growth-1-text', count: data?.totals.foundational ?? 0,
      members: data?.tiers.foundational ?? [] },
  ]

  return (
    <>
      {/* Summary stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Total Members" value={data.totals.total} />
        {tiers.map(t => <StatCard label={t.label} value={t.count} accent={t.color} />)}
      </div>

      {/* Three tier columns with member lists */}
      <div className="grid lg:grid-cols-3 gap-4">
        {tiers.map(tier => (
          <div className="rounded-xl border border-surface-border bg-surface overflow-hidden">
            <div className={`flex items-center justify-between px-4 py-3 ${tier.color}`}>
              <div>
                <h3>{tier.label}</h3>
                <p className="text-xs opacity-80">{tier.description}</p>
              </div>
              <span className="text-2xl font-bold">{tier.count}</span>
            </div>
            <div className="max-h-[400px] overflow-y-auto">
              {tier.members.map(m => <MemberRow member={m} />)}
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
```

### 7. Seeder: completion data scaled by entity state

Seed lesson completions proportional to the member's growth stage — more advanced members have completed more lessons:

```php
$stageProgress = match ($member->growth_stage) {
    'new'           => ['fu' => 0, 'nlj' => 0, 'milestones' => 0],
    'connected'     => ['fu' => rand(2, 3), 'nlj' => 0, 'milestones' => 0],
    'growing'       => ['fu' => rand(5, 6), 'nlj' => rand(1, 2), 'milestones' => 1],
    'serving'       => ['fu' => 8, 'nlj' => rand(3, 5), 'milestones' => 2],
    'leader_ready'  => ['fu' => 8, 'nlj' => 8, 'milestones' => 4],
};

// Attach first N lessons from each track (sequential completion)
for ($i = 0; $i < $stageProgress['fu']; $i++) {
    $completed[] = $followUpLessons[$i]->id;
}
// ... attach with completion dates spread over time
foreach ($completed as $index => $lessonId) {
    $lesson->members()->attach($member->id, [
        'completed_at' => $member->created_at->copy()->addWeeks($index + 1),
        'completed_by' => $admin?->id,
    ]);
}
```

Key: completions are **sequential** (L1 before L2 before L3) and **spread over time** (weekly intervals from member creation date). This produces realistic-looking demo data.

### 8. Two-tab page structure

Use a tab bar to switch between monitoring grid and report screen:

```tsx
export function DiscipleshipPage() {
  const [tab, setTab] = useState<'monitoring' | 'life-group'>('monitoring')
  return (
    <div>
      <div className="mb-4 flex gap-1 border-b border-surface-border">
        <TabButton active={tab === 'monitoring'} onClick={() => setTab('monitoring')} icon={<Check />}>
          NLJ Monitoring
        </TabButton>
        <TabButton active={tab === 'life-group'} onClick={() => setTab('life-group')} icon={<Users />}>
          Life Group Report
        </TabButton>
      </div>
      {tab === 'monitoring' ? <MonitoringSheet token={token} /> : <LifeGroupReport token={token} />}
    </div>
  )
}
```

## Checklist

- [ ] Migration: items table + pivot with audit fields (completed_at, completed_by) + unique constraint
- [ ] Migration: scalar fields on existing entity (evangelism_date, church_role, etc.)
- [ ] Models: Item model with `members()` BelongsToMany + pivot data; existing model with `lessons()` relationship
- [ ] Controller: monitoring endpoint (single query for completed lessons, not N+1)
- [ ] Controller: toggle endpoint (attach/detach with audit data)
- [ ] Controller: report endpoint (categorize by business rules, return tiers + totals)
- [ ] Routes: non-resource endpoints (GET monitoring, POST toggle, GET report)
- [ ] Frontend API types: Lesson, MonitoringMember (with completed_lessons array), LifeGroupReport
- [ ] Matrix grid UI: sticky name column, two-row header, click-to-toggle cells, milestone vs lesson coloring
- [ ] Report UI: stat cards + 3-tier columns with member lists
- [ ] Two-tab page structure
- [ ] Seeder: sequential completions scaled by growth stage, spread over time
- [ ] `npx tsc --noEmit` passes clean

## Pitfall: N+1 on monitoring endpoint

Loading each member's completed lessons individually causes N+1 queries. Fix: use a single `\DB::table('lesson_member')->whereIn('member_id', ...)` query and group by member_id in PHP. This returns a map of `member_id → [lesson_id, ...]` in one query.

## Adding CRUD to the catalog (optional extension)

The skill above assumes lessons are **seed-only reference data**. That was the original assumption — but real users (a pastor) may need to add, rename, reorder, or delete lessons from the UI. When that happens, add CRUD to the **same controller** that already has the non-CRUD endpoints. This is a clean hybrid pattern — no new controller, no new model.

### Backend: add CRUD methods to the existing controller

```php
// Same DiscipleshipController — add these alongside monitoring/toggleLesson/lifeGroupReport

public function index(): JsonResponse
{
    $lessons = Lesson::orderBy('track')->orderBy('sort_order')->get();
    return response()->json($lessons->map(fn (Lesson $l) => [
        'id' => $l->id, 'name' => $l->name, 'track' => $l->track, 'sort_order' => $l->sort_order,
    ]));
}

public function store(Request $request): JsonResponse
{
    $validated = $request->validate([
        'name' => ['required', 'string', 'max:255'],
        'track' => ['required', 'in:follow_up,nlj,milestone'],
        'sort_order' => ['sometimes', 'integer'],
    ]);
    // Auto-calculate sort_order if omitted — append to end of track
    if (!isset($validated['sort_order'])) {
        $validated['sort_order'] = (Lesson::where('track', $validated['track'])->max('sort_order') ?? 0) + 1;
    }
    $lesson = Lesson::create($validated);
    return response()->json($lesson, 201);
}

public function update(Request $request, Lesson $lesson): JsonResponse
{
    $validated = $request->validate([
        'name' => ['sometimes', 'required', 'string', 'max:255'],
        'track' => ['sometimes', 'required', 'in:follow_up,nlj,milestone'],
        'sort_order' => ['sometimes', 'integer'],
    ]);
    $lesson->update($validated);
    return response()->json($lesson);
}

public function destroy(Lesson $lesson): JsonResponse
{
    $lesson->delete(); // pivot rows cascade-delete via FK
    return response()->json(['message' => 'Lesson deleted']);
}
```

### Route: apiResource with `->only()` — critical for toggle-route safety

```php
Route::apiResource('discipleship/lessons', DiscipleshipController::class)
    ->only(['index', 'store', 'update', 'destroy']);
Route::post('/discipleship/lessons/{lesson}/toggle', [DiscipleshipController::class, 'toggleLesson']);
```

**Pitfall:** use `->only(['index','store','update','destroy'])` — do NOT include `show`. A `show` route would register `GET /discipleship/lessons/{lesson}`, which itself doesn't conflict with `POST .../toggle`, but omitting `show` keeps the route surface minimal and matches the no-detail-modal UI. More importantly, placing the `apiResource` **before** the custom `{lesson}/toggle` route ensures the resource routes don't shadow the toggle path (they won't since methods differ, but ordering keeps it readable). The `lesson_member` pivot's `cascadeOnDelete` FK means destroying a lesson also removes all completion records — surface this in the delete confirm dialog.

### Frontend: add a third tab — Lessons management

Add a third `TabButton` (BookOpen icon) to the page, and a `LessonsManager` component that lists lessons grouped by track, each group as a table with edit/delete actions:

```tsx
type Tab = 'monitoring' | 'life-group' | 'lessons'

// TabButton for lessons
<TabButton active={tab === 'lessons'} onClick={() => setTab('lessons')} icon={<BookOpen size={16} strokeWidth={1.5} />}>
  Lessons
</TabButton>

// LessonsManager: fetchLessons → group by track → render tables per track
// Add-lesson button opens LessonForm (FormModal with name + track select + optional sort_order)
// Delete uses useConfirm with cascade warning; save uses useToast
```

The `LessonForm` follows the exact `MinistryForm` pattern: `useState` fields, `setField` dirty-tracking wrapper, `FieldError` for validation, `FormModal` wrapper. Track options are the same three values as the `track` column. `sort_order` is optional — backend auto-appends if omitted.

API layer additions in `api.ts`: `LessonPayload` interface + `fetchLessons`/`createLesson`/`updateLesson`/`deleteLesson` — same `request<T>()` wrapper pattern as all other CRUD functions.

## What NOT to add

- No separate detail modal for individual lessons — the grid IS the detail view
- No undo-delete pattern for lessons — toggling is not deletion; lesson deletion cascade-removes pivot rows, which is the correct behavior
- Do NOT add CRUD for lessons **unless the user asks** — default to seed-only (see extension section above). The catalog-as-reference-data assumption holds until a real user needs to manage it from the UI. If asked, it's a small, clean addition to the same controller — not a new module.
