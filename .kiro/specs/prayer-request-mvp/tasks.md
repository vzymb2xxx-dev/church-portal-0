# Implementation Plan: Prayer Request MVP

## Overview

Refactor the existing prayer request system from its legacy schema (priority, is_confidential, is_answered, member_id, assigned_to) into the MVP shape. A new migration drops legacy columns and adds `visibility` + `anonymous`. The backend controller, form request, and model are replaced in-place. On the frontend, `PrayerRequestsPage.tsx` is fully rewritten with role-aware UI, `GuestPrayerPage.tsx` is deleted, and a KPI card is added to the Dashboard.

**Key implementation notes:**
- The migration includes a data migration to coerce old status values (`open`/`in_prayer`/`follow_up` → `active`)
- All permission logic lives in the controller — no route-level role middleware for prayer routes
- Edit/Delete buttons are rendered for all rows but disabled (not hidden) for non-owners
- `GuestPrayerPage` route (`/guest-home`) must be redirected to `/prayer-requests`

---
  
## Tasks

- [x] 1. Database migration — refactor prayer_requests table to MVP schema
  - Create a new migration file `xxxx_refactor_prayer_requests_to_mvp.php` in `backend/database/migrations/`
  - In `up()`:
    - Drop foreign keys: `$table->dropForeign(['member_id'])` and `$table->dropForeign(['assigned_to'])`
    - Drop columns: `member_id`, `assigned_to`, `priority`, `is_confidential`, `is_answered`, `answered_at`, `answer_notes`
    - Add `$table->string('visibility')->default('church_members')->after('category')`
    - Add `$table->boolean('anonymous')->default(false)->after('visibility')`
    - Run data migration: `DB::statement("UPDATE prayer_requests SET status = CASE WHEN status = 'closed' THEN 'closed' ELSE 'active' END")`
  - In `down()`: recreate all dropped columns as nullable (including nullable foreign keys) and drop `visibility`/`anonymous`
  - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6_

- [x] 2. Update PrayerRequest model
  - In `backend/app/Models/PrayerRequest.php`:
    - Replace `$fillable` with: `['created_by', 'title', 'description', 'category', 'visibility', 'status', 'anonymous']`
    - Replace `$casts` with: `['anonymous' => 'boolean']`
    - Remove the `member()` and `assignee()` relation methods
    - Keep only the `creator()` relation: `$this->belongsTo(User::class, 'created_by')`
  - _Requirements: 12.1, 12.2_

- [x] 3. Replace PrayerRequestRequest validation rules
  - In `backend/app/Http/Requests/PrayerRequestRequest.php`:
    - Replace `private const CATEGORIES` with: `['health', 'family', 'financial', 'spiritual', 'work', 'other']`
    - Replace `private const STATUSES` with: `['active', 'answered', 'closed', 'archived']`
    - Add `private const VISIBILITY = ['church_members', 'leaders_only']`
    - Replace `rules()` entirely — remove `member_id`, `assigned_to`, `priority`, `is_confidential`, `is_answered`, `answered_at`, `answer_notes`
    - New rules: `title` (required on POST, max:255), `description` (nullable string), `category` (required on POST, Rule::in CATEGORIES), `visibility` (required on POST, Rule::in VISIBILITY), `status` (sometimes, Rule::in STATUSES), `anonymous` (sometimes, boolean)
    - Use `$this->isMethod('PUT')` to set `sometimes` for PUT requests
  - _Requirements: 10.3, 10.7, 12.4, 12.5, 12.6_

- [x] 4. Replace PrayerRequestController with MVP logic
  - In `backend/app/Http/Controllers/PrayerRequestController.php`:
    - Define leader roles constant at top: `['super_admin', 'head_pastor', 'lead_pastor', 'life_group_leader']`
    - Remove `canManageConfidential()` helper method
    - Rewrite `index()`: check `$user->hasAnyRole(LEADER_ROLES)` → if not leader, add `where('visibility', 'church_members')`; apply `search` filter on title+description; apply `status` filter; `paginate(20)`; eager load `creator:id,name`; return `{ data, meta: { current_page, last_page, total } }`
    - Rewrite `store()`: check leader status; if non-leader and `visibility === 'leaders_only'`, return 422 with field error; create with `created_by = $user->id` and default `status = 'active'`; return with `creator:id,name` loaded, HTTP 201
    - Rewrite `update()`: check owner (`$prayerRequest->created_by === $user->id`) or leader; return 403 if neither; call `$prayerRequest->update($request->validated())`; return with `creator:id,name`
    - Rewrite `destroy()`: same owner/leader check; return 403 if neither; delete and return 200 with message
  - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 3.1, 4.1, 5.1, 5.2, 6.1, 9.2, 9.5, 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7_

- [x] 5. Update prayer-request routes in api.php
  - In `backend/routes/api.php`:
    - Remove the current split (standalone `Route::post('/prayer-requests', ...)` and `Route::apiResource(...)->except(['show', 'store'])` with role middleware)
    - Replace with single: `Route::apiResource('prayer-requests', PrayerRequestController::class)->except(['show'])`
    - Ensure the route is inside the `auth:sanctum` middleware group
  - _Requirements: 10.1_

- [x] 6. Add prayer request counts to DashboardController
  - In `backend/app/Http/Controllers/DashboardController.php`:
    - Add `use App\Models\PrayerRequest;` import at top
    - Add to the `$payload` array: `'active_prayer_requests' => PrayerRequest::where('status', 'active')->count()`
    - Also add: `'answered_prayer_requests' => PrayerRequest::where('status', 'answered')->count()` and `'closed_prayer_requests' => PrayerRequest::where('status', 'closed')->count()`
  - _Requirements: 11.1, 11.2, 11.3_

- [x] 7. Update api.ts types for MVP prayer request schema
  - In `frontend/src/lib/api.ts`:
    - Remove `PrayerPriority` type export
    - Replace `PrayerCategory` union with: `'health' | 'family' | 'financial' | 'spiritual' | 'work' | 'other'`
    - Replace `PrayerStatus` union with: `'active' | 'answered' | 'closed' | 'archived'`
    - Add `export type PrayerVisibility = 'church_members' | 'leaders_only'`
    - Replace `PrayerRequest` interface: remove `member_id`, `assigned_to`, `priority`, `is_confidential`, `is_answered`, `answered_at`, `answer_notes`, `member`, `assignee`; add `visibility: PrayerVisibility`, `anonymous: boolean`, update `creator` to `Pick<User, 'id' | 'name'> | null`
    - Replace `PrayerRequestPayload` interface: `title`, `description?`, `category`, `visibility`, `status?`, `anonymous?` — remove all legacy fields
    - Add optional prayer counts to `DashboardStats` interface: `active_prayer_requests?: number`, `answered_prayer_requests?: number`, `closed_prayer_requests?: number`
  - _Requirements: 10.3, 11.2, 12.1, 12.2_

- [x] 8. Rewrite PrayerRequestsPage.tsx
  - Replace `frontend/src/pages/PrayerRequestsPage.tsx` entirely:
  - **Imports**: remove `fetchUsers`, `SearchableSelect`, `Member`, `PrayerPriority`. Add `PrayerVisibility`, `User` from api; `ChevronLeft`, `ChevronRight`, `Heart` from lucide-react
  - **Context**: read `{ token, user }` from `useOutletContext<{ token: string; user: User }>()`
  - **Leader detection**: `const LEADER_ROLES = ['super_admin', 'head_pastor', 'lead_pastor', 'life_group_leader'] as const` and `const isLeader = LEADER_ROLES.includes(user.role as typeof LEADER_ROLES[number])`
  - **Enum tables**: define `CATEGORIES`, `STATUSES` (with Tailwind badge classNames), `VISIBILITY` display arrays
  - **Helpers**: `submittedBy(req)` — returns `'Anonymous'` if `req.anonymous && !isLeader`, else `req.creator?.name ?? '—'`; `canMutate(req)` — returns `isLeader || req.created_by === user.id`
  - **State**: `requests`, `meta`, `page`, `search`, `debouncedSearch`, `statusFilter`, `loading`, `error`, `showForm`, `editing`, `detailRequest`, `saving`, `formDirty`
  - **load()**: `useCallback` on `[token, debouncedSearch, statusFilter, page]`; passes `page`, `search`, `status` params; sets `requests` and `meta`
  - **Filter reset**: `useEffect` resets `page` to 1 when `debouncedSearch` or `statusFilter` changes
  - **Debounce**: 300ms setTimeout for `search` → `debouncedSearch`
  - **PrayerRequestForm sub-component**: props `{ request, isLeader, onSave, onCancel, saving, onDirtyChange }`; fields: Title (required, maxLength 255), Description (textarea, optional), Category (select), Visibility (select; `leaders_only` option only shown when `isLeader`), Anonymous (checkbox), Status (select, edit mode only); dirty tracking via `JSON.stringify` compare; catch errors with `parseValidationErrors` + `FieldError`
  - **PrayerRequestDetailModal sub-component**: shows all fields read-only; anonymous-aware Submitted By; footer: always Close button; Edit + Delete only if `canMutate(req)`; Leader-only Close Request button calls `updatePrayerRequest(token, req.id, { status: 'closed' })` then closes modal and calls `load()`
  - **Table**: columns Title, Category, Status (badge), Submitted By, Date (`fmtDate`), Actions; Edit + Delete buttons on every row; `disabled={!canMutate(req)}` + `aria-disabled`; click on row opens detail modal (stop propagation on actions cell)
  - **Delete flow**: `useConfirm` → optimistic remove from `requests` → `useUndoToast` → deferred `deletePrayerRequest` on expiry; on 403 response show `ErrorBanner` and reload
  - **Pagination**: render only when `(meta?.last_page ?? 1) > 1`; ChevronLeft/ChevronRight buttons with `disabled` when at boundary; "Page X of Y" text
  - **Empty/no-results states**: `EmptyState` when `requests.length === 0 && !debouncedSearch && !statusFilter`; inline no-results block with clear-filters button otherwise
  - **Skeleton**: `MemberTableSkeleton` while loading
  - _Requirements: 1.1–1.10, 2.1–2.4, 3.1–3.4, 4.1–4.7, 5.1–5.6, 6.1–6.6, 7.1–7.4, 8.1–8.4, 9.1–9.5_

- [x] 9. Delete GuestPrayerPage and update App.tsx routing
  - Delete `frontend/src/pages/GuestPrayerPage.tsx`
  - In `frontend/src/App.tsx`:
    - Remove the `import` for `GuestPrayerPage`
    - Remove or redirect the `/guest-home` route — replace with `<Navigate to="/prayer-requests" replace />` so any existing bookmarks redirect cleanly
    - Verify the `guest` role default redirect points to `/prayer-requests` (not `/guest-home`)
  - _Requirements: (design: GuestPrayerPage deletion)_

- [x] 10. Add prayer requests KPI card to Dashboard
  - In `frontend/src/pages/Dashboard.tsx`:
    - Add `Heart` to the lucide-react import
    - Add a `KpiCard` to the existing KPI grid using `stats.active_prayer_requests ?? 0`
    - Label: `"Prayer Requests"`; sub-text: joined `answered`/`closed` counts if present, fallback `"Active requests"`
    - Adjust the KPI grid column class if needed to accommodate the additional card (e.g. `lg:grid-cols-5` or allow wrap)
  - _Requirements: 11.1, 11.3_

- [x] 11. Backend feature tests for prayer request permissions
  - In `backend/tests/Feature/` create or update `PrayerRequestTest.php`:
    - Member cannot see `leaders_only` requests in index response
    - Leader can see `leaders_only` requests in index response
    - Member submitting `visibility=leaders_only` → 422 with `errors.visibility`
    - Non-owner non-leader PUT → 403
    - Non-owner non-leader DELETE → 403
    - Owner can PUT own request → 200
    - Owner can DELETE own request → 200
    - Leader can PUT any request → 200
    - Leader can DELETE any request → 200
    - `GET /api/dashboard/stats` response includes `active_prayer_requests` key
  - _Requirements: 1.2, 1.3, 5.1, 5.2, 6.1, 9.2, 9.5, 10.2, 10.4, 10.5, 11.2_

---

## Notes

- Run migration inside Docker: `docker compose exec backend php artisan migrate`
- Run tests: `docker compose exec backend php artisan test --filter=PrayerRequest`
- Frontend type errors will appear after Task 7 until Task 8 is complete — fix in sequence
- The `GuestPrayerPage` deletion (Task 9) can be done before or after Task 8; it's independent
- No new npm packages or Composer packages required

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1", "7"] },
    { "id": 1, "tasks": ["2", "3"] },
    { "id": 2, "tasks": ["4", "5"] },
    { "id": 3, "tasks": ["6", "8", "9"] },
    { "id": 4, "tasks": ["10", "11"] }
  ]
}
```
