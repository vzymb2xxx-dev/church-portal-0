# Design Document: Prayer Request MVP

## Overview

Refactor the existing prayer request system from its legacy shape into the MVP schema and UI. The two existing pages (`PrayerRequestsPage.tsx` and `GuestPrayerPage.tsx`) are consolidated into a single `PrayerRequestsPage` that serves both Members and Leaders with role-aware UI. The backend model, form request, controller, and dashboard stats are all replaced in-place — no new files, no new abstractions, minimum diff.

The key design shifts:
- **Schema**: Drop `member_id`, `assigned_to`, `priority`, `is_confidential`, `is_answered`, `answered_at`, `answer_notes`. Add `visibility` (string, default `church_members`) and `anonymous` (boolean, default `false`).
- **Access control**: From `is_confidential` guard → `visibility` enum + role check. From `assigned_to`-based owner check → `created_by`-based owner check.
- **Frontend**: Single page with role-aware column rendering and action gating. `GuestPrayerPage.tsx` deleted.

---

## Architecture

```mermaid
graph TD
    A[PrayerRequestsPage.tsx] -->|fetchPrayerRequests / create / update / delete| B[api.ts]
    B -->|Bearer token| C[GET/POST/PUT/DELETE /api/prayer-requests]
    C --> D[PrayerRequestController]
    D -->|visibility filter| E[(prayer_requests table)]
    D -->|with creator:id,name| E
    F[Dashboard.tsx] -->|fetchDashboard| G[DashboardController.stats]
    G -->|active_prayer_requests count| E
```

---

## Components and Interfaces

### Backend: Migration

New migration (`xxxx_refactor_prayer_requests_to_mvp`):

```php
// Up
Schema::table('prayer_requests', function (Blueprint $table) {
    $table->dropForeign(['member_id']);
    $table->dropForeign(['assigned_to']);
    $table->dropColumn(['member_id', 'assigned_to', 'priority',
                        'is_confidential', 'is_answered', 'answered_at', 'answer_notes']);

    $table->string('visibility')->default('church_members')->after('category');
    $table->boolean('anonymous')->default(false)->after('visibility');

    // Migrate old status values to MVP values
    // open → active, in_prayer → active, follow_up → active, closed → closed
    DB::statement("UPDATE prayer_requests SET status = CASE
        WHEN status = 'closed' THEN 'closed'
        ELSE 'active'
    END");
});

// Down: recreate dropped columns (nullable for safety)
```

**Data migration note**: Old `open`, `in_prayer`, `follow_up` statuses all map to `active`; `closed` stays `closed`.

---

### Backend: PrayerRequest Model

Replace `$fillable` and `$casts`, remove `member()` and `assignee()` relations:

```php
protected $fillable = [
    'created_by',
    'title',
    'description',
    'category',
    'visibility',
    'status',
    'anonymous',
];

protected $casts = [
    'anonymous' => 'boolean',
];

// Keep only:
public function creator(): BelongsTo
{
    return $this->belongsTo(User::class, 'created_by');
}
```

---

### Backend: PrayerRequestRequest

Replace validation rules entirely:

```php
private const CATEGORIES = ['health', 'family', 'financial', 'spiritual', 'work', 'other'];
private const STATUSES   = ['active', 'answered', 'closed', 'archived'];
private const VISIBILITY = ['church_members', 'leaders_only'];

public function rules(): array
{
    $sometimes = $this->isMethod('PUT');
    return [
        'title'       => [$sometimes ? 'sometimes' : 'required', 'string', 'max:255'],
        'description' => ['nullable', 'string'],
        'category'    => [$sometimes ? 'sometimes' : 'required', Rule::in(self::CATEGORIES)],
        'visibility'  => [$sometimes ? 'sometimes' : 'required', Rule::in(self::VISIBILITY)],
        'status'      => ['sometimes', Rule::in(self::STATUSES)],
        'anonymous'   => ['sometimes', 'boolean'],
    ];
}
```

---

### Backend: PrayerRequestController

Full replacement. Leader roles: `['super_admin', 'head_pastor', 'lead_pastor', 'life_group_leader']`.

**`index()`**:
```php
public function index(Request $request): JsonResponse
{
    $user = $request->user();
    $isLeader = $user->hasAnyRole(['super_admin', 'head_pastor', 'lead_pastor', 'life_group_leader']);

    $query = PrayerRequest::with('creator:id,name')->latest();

    if (!$isLeader) {
        $query->where('visibility', 'church_members');
    }

    if ($request->filled('search')) {
        $s = $request->input('search');
        $query->where(fn($q) =>
            $q->where('title', 'like', "%{$s}%")
              ->orWhere('description', 'like', "%{$s}%")
        );
    }

    if ($request->filled('status')) {
        $query->where('status', $request->input('status'));
    }

    $page = $query->paginate(20);

    return response()->json([
        'data' => $page->items(),
        'meta' => [
            'current_page' => $page->currentPage(),
            'last_page'    => $page->lastPage(),
            'total'        => $page->total(),
        ],
    ]);
}
```

**`store()`**:
```php
public function store(PrayerRequestRequest $request): JsonResponse
{
    $validated = $request->validated();
    $user = $request->user();
    $isLeader = $user->hasAnyRole(['super_admin', 'head_pastor', 'lead_pastor', 'life_group_leader']);

    if (!$isLeader && ($validated['visibility'] ?? '') === 'leaders_only') {
        return response()->json([
            'message' => 'The given data was invalid.',
            'errors'  => ['visibility' => ['Members cannot set visibility to leaders_only.']],
        ], 422);
    }

    $prayerRequest = PrayerRequest::create([
        ...$validated,
        'created_by' => $user->id,
        'status'     => $validated['status'] ?? 'active',
    ]);

    return response()->json($prayerRequest->load('creator:id,name'), 201);
}
```

**`update()`**:
```php
public function update(PrayerRequestRequest $request, PrayerRequest $prayerRequest): JsonResponse
{
    $user = $request->user();
    $isLeader = $user->hasAnyRole(['super_admin', 'head_pastor', 'lead_pastor', 'life_group_leader']);
    $isOwner  = $prayerRequest->created_by === $user->id;

    if (!$isLeader && !$isOwner) {
        return response()->json(['message' => 'Forbidden.'], 403);
    }

    $prayerRequest->update($request->validated());

    return response()->json($prayerRequest->load('creator:id,name'));
}
```

**`destroy()`**:
```php
public function destroy(Request $request, PrayerRequest $prayerRequest): JsonResponse
{
    $user = $request->user();
    $isLeader = $user->hasAnyRole(['super_admin', 'head_pastor', 'lead_pastor', 'life_group_leader']);
    $isOwner  = $prayerRequest->created_by === $user->id;

    if (!$isLeader && !$isOwner) {
        return response()->json(['message' => 'Forbidden.'], 403);
    }

    $prayerRequest->delete();
    return response()->json(['message' => 'Prayer request deleted.']);
}
```

---

### Backend: DashboardController

Add `active_prayer_requests` (and optional `answered`/`closed` counts) to `stats()`. Import `PrayerRequest` at top of file.

```php
// In $payload array, after 'total_events':
'active_prayer_requests' => PrayerRequest::where('status', 'active')->count(),
```

Optionally (cheap, same table scan):
```php
'answered_prayer_requests' => PrayerRequest::where('status', 'answered')->count(),
'closed_prayer_requests'   => PrayerRequest::where('status', 'closed')->count(),
```

---

### Backend: Routes

The existing route split (`POST` open to all; `index/update/destroy` behind `role:`) needs updating. Under the MVP, all four endpoints are available to all authenticated users — auth middleware plus controller-level permission checks is sufficient. Remove the split and the `role:` middleware from prayer-request routes:

```php
// Replace the current split with:
Route::apiResource('prayer-requests', PrayerRequestController::class)
    ->except(['show']);
```

The controller enforces who can see what (visibility filter in `index`) and who can mutate what (owner/leader check in `update`/`destroy`). No route-level role middleware needed.

---

### Frontend: api.ts — Type Changes

Replace the three old prayer type aliases and the two interfaces:

```typescript
// Remove:
// export type PrayerCategory = 'healing' | 'family' | 'employment' | ...
// export type PrayerPriority = 'low' | 'normal' | 'urgent'
// export type PrayerStatus = 'open' | 'in_prayer' | 'follow_up' | 'closed'

// Add:
export type PrayerCategory  = 'health' | 'family' | 'financial' | 'spiritual' | 'work' | 'other'
export type PrayerStatus    = 'active' | 'answered' | 'closed' | 'archived'
export type PrayerVisibility = 'church_members' | 'leaders_only'

export interface PrayerRequest {
  id: number
  created_by: number | null
  title: string
  description: string | null
  category: PrayerCategory
  visibility: PrayerVisibility
  status: PrayerStatus
  anonymous: boolean
  creator: Pick<User, 'id' | 'name'> | null
  created_at: string
  updated_at: string
}

export interface PrayerRequestPayload {
  title: string
  description?: string | null
  category: PrayerCategory
  visibility: PrayerVisibility
  status?: PrayerStatus
  anonymous?: boolean
}
```

Also update `DashboardStats` to include the new counts:
```typescript
export interface DashboardStats {
  // ...existing fields...
  active_prayer_requests?: number
  answered_prayer_requests?: number
  closed_prayer_requests?: number
}
```

The four API functions (`fetchPrayerRequests`, `createPrayerRequest`, `updatePrayerRequest`, `deletePrayerRequest`) need no signature changes — only the payload/response types change.

---

### Frontend: PrayerRequestsPage.tsx

Full rewrite. Follows the same structural pattern as `GroupsPage.tsx` / existing `PrayerRequestsPage.tsx`.

**Context**: Page reads `{ token, user }` from `useOutletContext` (App.tsx's Shell already exposes `user`). Leader detection:

```typescript
const { token, user } = useOutletContext<{ token: string; user: User }>()
const LEADER_ROLES: Role[] = ['super_admin', 'head_pastor', 'lead_pastor', 'life_group_leader']
const isLeader = LEADER_ROLES.includes(user.role)
```

**Enum display tables** (replacing old `CATEGORIES`/`PRIORITIES`/`STATUSES`):

```typescript
const CATEGORIES: { value: PrayerCategory; label: string }[] = [
  { value: 'health',    label: 'Health'    },
  { value: 'family',   label: 'Family'    },
  { value: 'financial',label: 'Financial' },
  { value: 'spiritual',label: 'Spiritual' },
  { value: 'work',     label: 'Work'      },
  { value: 'other',    label: 'Other'     },
]

const STATUSES: { value: PrayerStatus; label: string; className: string }[] = [
  { value: 'active',   label: 'Active',   className: 'bg-primary-light text-primary-text'   },
  { value: 'answered', label: 'Answered', className: 'bg-success-light text-success-text'   },
  { value: 'closed',   label: 'Closed',   className: 'bg-surface text-muted'                },
  { value: 'archived', label: 'Archived', className: 'bg-warning-light text-warning-text'   },
]

const VISIBILITY: { value: PrayerVisibility; label: string }[] = [
  { value: 'church_members', label: 'Church members' },
  { value: 'leaders_only',   label: 'Leaders only'   },
]
```

**State**:
```typescript
const [requests, setRequests] = useState<PrayerRequest[]>([])
const [meta, setMeta] = useState<{ current_page: number; last_page: number; total: number } | null>(null)
const [page, setPage] = useState(1)
const [search, setSearch] = useState('')
const [debouncedSearch, setDebouncedSearch] = useState('')
const [statusFilter, setStatusFilter] = useState('')
const [loading, setLoading] = useState(true)
const [error, setError] = useState('')
const [showForm, setShowForm] = useState(false)
const [editing, setEditing] = useState<PrayerRequest | null>(null)
const [detailRequest, setDetailRequest] = useState<PrayerRequest | null>(null)
const [saving, setSaving] = useState(false)
const [formDirty, setFormDirty] = useState(false)
```

**Data flow** — `load()` as `useCallback` dep on `[token, debouncedSearch, statusFilter, page]`:
```typescript
const load = useCallback(() => {
  const params: Record<string, string> = { page: String(page) }
  if (debouncedSearch) params.search = debouncedSearch
  if (statusFilter) params.status = statusFilter
  setLoading(true)
  setError('')
  fetchPrayerRequests(token, params)
    .then(r => { setRequests(r.data); setMeta(r.meta) })
    .catch(err => { setError(err.message ?? 'Failed to load'); setRequests([]) })
    .finally(() => setLoading(false))
}, [token, debouncedSearch, statusFilter, page])
```

Search/filter changes reset `page` to 1:
```typescript
useEffect(() => {
  setPage(1)
}, [debouncedSearch, statusFilter])
```

Debounce (300 ms) for search input — same pattern as existing page.

**"Submitted By" column** — anonymous-aware helper:
```typescript
function submittedBy(req: PrayerRequest): string {
  if (req.anonymous && !isLeader) return 'Anonymous'
  return req.creator?.name ?? '—'
}
```

**Table columns**: Title, Category, Status, Submitted By, Date, Actions.

**Action gating** (Req 1.10 — buttons rendered for all rows, disabled for non-owner Members):
```typescript
const canMutate = (req: PrayerRequest) =>
  isLeader || req.created_by === user.id
```

Edit/Delete buttons use `disabled={!canMutate(req)}` with `aria-disabled`. This matches the requirement to render them but disable them — not hide them.

**Create/Edit form** (`PrayerRequestForm` sub-component):
- Fields: Title (required), Description (textarea, optional), Category (select), Visibility (select; `leaders_only` option only shown if `isLeader`), Anonymous (checkbox), Status (select; only shown in edit mode)
- Pre-populate all fields in edit mode from the `editing` request
- Dirty tracking same pattern as existing page (`JSON.stringify` compare)
- Errors via `parseValidationErrors` + `FieldError`

**Detail modal** (`PrayerRequestDetailModal`):
- Shows all fields read-only, respects anonymous rule for Submitted By
- Footer buttons: always show Close; Edit and Delete only if `canMutate(req)` is true
- Leader Close button → calls `updatePrayerRequest(token, req.id, { status: 'closed' })` then refreshes

**Delete flow** — identical pattern to existing page:
1. `useConfirm` dialog
2. Optimistic removal from list
3. `useUndoToast` for undo window
4. Deferred `deletePrayerRequest` call on expiry

**Pagination** — follows `DonatePage.tsx` pattern (only rendered when `lastPage > 1`):
```tsx
{(meta?.last_page ?? 1) > 1 && (
  <div className="flex items-center justify-end gap-2">
    <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} aria-label="Previous page"
      className="rounded p-1 text-muted hover:text-ink disabled:opacity-40 ...">
      <ChevronLeft size={18} strokeWidth={1.5} />
    </button>
    <span className="text-sm text-muted">Page {page} of {meta?.last_page}</span>
    <button onClick={() => setPage(p => Math.min(meta?.last_page ?? 1, p + 1))} disabled={page === meta?.last_page} aria-label="Next page"
      className="rounded p-1 text-muted hover:text-ink disabled:opacity-40 ...">
      <ChevronRight size={18} strokeWidth={1.5} />
    </button>
  </div>
)}
```

---

### Frontend: GuestPrayerPage.tsx — Deletion

`GuestPrayerPage.tsx` is deleted. Its route in `App.tsx` is removed. The guest prayer submission flow is replaced by the unified `PrayerRequestsPage`. Members (including guests after login) use the same "Add Request" button and create modal.

In `App.tsx`:
- Remove the `import` for `GuestPrayerPage`
- Remove the `/guest-home` route (or redirect it to `/prayer-requests` if guests previously landed there)
- Check the `guest` role redirect logic — ensure `/guest-home` now points to `/prayer-requests`

---

### Frontend: Dashboard.tsx — Prayer Request KPI Card

Add one `KpiCard` to the existing KPI grid. The `DashboardStats` type already has `active_prayer_requests?` — use it:

```tsx
<KpiCard
  icon={<Heart size={18} strokeWidth={1.5} />}
  label="Prayer Requests"
  value={stats.active_prayer_requests ?? 0}
  sub={[
    stats.answered_prayer_requests != null ? `${stats.answered_prayer_requests} answered` : null,
    stats.closed_prayer_requests != null    ? `${stats.closed_prayer_requests} closed`    : null,
  ].filter(Boolean).join(' · ') || 'Active requests'}
  color="primary"
/>
```

The KPI grid currently uses `lg:grid-cols-4`. Adding a fifth card changes it to `lg:grid-cols-5` or wraps naturally — match the existing grid class or bump the column count to accommodate.

---

## Data Models

### PrayerRequest (MVP schema)

| Column       | Type     | Default           | Notes                        |
|--------------|----------|-------------------|------------------------------|
| `id`         | bigint   | auto              |                              |
| `created_by` | FK→users | nullable          | Set by controller on `store` |
| `title`      | string   | required          | max 255                      |
| `description`| text     | nullable          |                              |
| `category`   | string   | `other`           | enum: health/family/financial/spiritual/work/other |
| `visibility` | string   | `church_members`  | enum: church_members/leaders_only |
| `status`     | string   | `active`          | enum: active/answered/closed/archived |
| `anonymous`  | boolean  | `false`           |                              |
| `created_at` | timestamp| auto              |                              |
| `updated_at` | timestamp| auto              |                              |

**Dropped columns**: `member_id`, `assigned_to`, `priority`, `is_confidential`, `is_answered`, `answered_at`, `answer_notes`

---

## Error Handling

| Scenario | Backend response | Frontend behaviour |
|---|---|---|
| Non-owner/non-leader attempts update | 403 | `ErrorBanner` shown; list reloaded |
| Non-owner/non-leader attempts delete | 403 | `ErrorBanner` shown; list reloaded (undo cancelled) |
| Member submits `visibility=leaders_only` | 422 with field error | `FieldError` on visibility field |
| Title missing or > 255 chars | 422 | `FieldError` on title |
| Invalid enum value | 422 | `FieldError` on field |
| Network failure on load | Error thrown | `ErrorBanner` with dismiss |

---

## Testing Strategy

### Backend unit tests

- `PrayerRequestController` index: Members don't see `leaders_only` requests; Leaders do
- `PrayerRequestController` store: Member with `visibility=leaders_only` → 422
- `PrayerRequestController` update/destroy: non-owner non-leader → 403; owner → 200; leader → 200
- `DashboardController` stats: `active_prayer_requests` key present in response
- `PrayerRequest` model: `anonymous` casts to boolean; old fields not fillable

### Frontend integration tests (if added)

- Create modal: submitting with empty title shows field error
- List: anonymous requests show "Anonymous" for Member role, actual name for Leader role
- Delete: undo flow restores item optimistically

### Manual verification checklist

- [ ] Migration runs without error on existing data (old status values coerced)
- [ ] `down()` restores columns cleanly
- [ ] Leader sees `leaders_only` items; Member does not
- [ ] Pagination shows only when `last_page > 1`
- [ ] GuestPrayerPage route returns 404 / redirects correctly

---

## Security Considerations

- **Visibility enforcement is server-side only** — the frontend filters the UI but the API is the authoritative gatekeeper. The `index` endpoint's `where('visibility', 'church_members')` for non-leaders cannot be bypassed client-side.
- **Owner check uses `created_by`** — compared against `$request->user()->id` in the controller, not a user-supplied value.
- **No mass-assignment risk** — `$fillable` explicitly excludes `created_by` from user input; it's set in the controller.
- **Guest role**: If the `guest` role is distinct from `member`, confirm it is not in the Leader roles list. Current `LEADER_ROLES` array does not include `guest` or `member`, so guests are correctly treated as Members.

---

## Dependencies

No new dependencies. Reuses:
- `ui.tsx`: `FormModal`, `ConfirmDialog`, `ErrorBanner`, `Skeleton`/`MemberTableSkeleton`, `useToast`, `useUndoToast`, `useConfirm`, `Table`, `TableHead`, `TableRow`, `TableCell`, `EmptyState`, `FieldError`, `parseValidationErrors`, `fmtDate`
- `lucide-react`: `ChevronLeft`, `ChevronRight`, `Heart`, `Pencil`, `Plus`, `Search`, `Trash2`, `X`, `EyeOff` (for leaders-only badge)
- Laravel: `Rule::in()`, `paginate()`, existing `auth:sanctum` middleware
