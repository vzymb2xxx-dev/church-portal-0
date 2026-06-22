---
name: add-crud-module
description: Add a new CRUD module (migration + model + controller + routes + API types + page + nav) to the Laravel+React+Tailwind church portal — the exact pattern used for Giving, Groups, Growth.
source: auto-skill
extracted_at: '2026-06-19T03:22:34.508Z'
---

# Add a CRUD Module to Laravel + React + Tailwind Portal

## Philosophy (ponytail ultra)

One module = one page, one nav tab, one route. No shared CRUD wrapper until 3+ pages share identical layouts. The pattern scales by addition — zero architecture change needed. Just follow the same files in the same order, every time.

## Procedure

### 1. Backend: Migration

Create migration in `backend/database/migrations/`. Follow the naming convention (`2024_01_01_000006_create_<table>_table.php`). Use:
- `foreignId('member_id')->nullable()->constrained()->nullOnDelete()` for optional member links (anonymous giving)
- `foreignId('member_id')->constrained()->cascadeOnDelete()` for required links (attendance)
- `string` (VARCHAR) for type/category columns that may expand later — NOT `enum`, which requires painful ALTER TABLE syntax for each new value. Controller `in:` validation provides the same constraint with zero migration cost when adding types. Use `enum` only for truly fixed, never-changing sets (e.g. `status` with 2-3 values that will never change).
- `decimal(12,2)` for money, `date` for dates
- `foreignId('recorded_by')->constrained('users')` for audit trail (who entered the record)

### 2. Backend: Model

Create `backend/app/Models/<Model>.php`. Use:
- `$fillable` array matching migration columns
- `$casts` for `decimal:2`, `date`, `boolean` fields
- `BelongsTo` relations for `member()`, `recorder()` / any foreign key
- `HasMany` / `HasOne` if other models will reference this one

### 3. Backend: Controller

Create `backend/app/Http/Controllers/<Controller>.php`. Follow MemberController pattern:
- `index()`: eager-load relations (`with('member')`), support filter params (search, type, date range) with conditional `where`/`whereHas`
- `store()`: validate with Laravel rules, set `recorded_by` from `$request->user()->id`, return with loaded relations
- `update()`: same validation (fields marked `sometimes`), return with loaded relations
- `destroy()`: simple delete + message
- Use `apiResource` — no need for `show()` unless there's a detail modal requirement

### 4. Backend: Routes

In `backend/routes/api.php`:
- Add `use` import for the new controller
- Add `Route::apiResource('<resource-name>', <Controller>::class)` inside the `auth:sanctum` group
- Resource name uses hyphens (`giving-records`) → API paths become `/api/giving-records`

### 5. Frontend: API types + functions

In `frontend/src/lib/api.ts`:
- Add interface for the entity (e.g. `GivingRecord`) — include relation snapshots as `Pick<Member, 'id' | 'name'> | null`
- Add interface for the payload (e.g. `GivingRecordPayload`) — create/update shapes
- Add 4 fetch functions: `fetch<Resource>s`, `create<Resource>`, `update<Resource>`, `delete<Resource>`
- Follow existing pattern: `request<T>()` wrapper, `headers(token)`, query string from `params`

### 6. Frontend: Page component

Create `frontend/src/pages/<Page>.tsx`. Follow GroupsPage pattern:
- **Form component** (inline, not separate file): `useState` for form fields, `useRef` for dirty tracking, `parseValidationErrors` for error display
- **Page component**: `useOutletContext<{ token }>()`, CRUD state (`records`, `editing`, `showForm`, `saving`, `loading`, `error`), `load()` as `useCallback` with filter params
- Search: debounced input (300ms timeout)
- Filters: `select` dropdowns for enum fields (type, status, etc.)
- List: responsive table or card layout, type badges with color classes (`bg-primary-light`/`bg-accent-light`)
- Undo delete: `useUndoToast` pattern — optimistic remove + undo callback + async delete on expire
- Summary banner: computed value (total amount, count) shown above list when data exists

### 7. Frontend: Nav + route

In `frontend/src/App.tsx`:
- Import the page component and its lucide icon
- Add to `navItems` array: `{ path: '/<path>', label: '<Label>', icon: <Icon .../> }`
- Add `<Route path="/<path>" element={<Page />} />` inside the Shell route group

That's it. No other files change.

## Checklist

- [ ] Migration created (foreign keys match the data model)
- [ ] Model created ($fillable, $casts, relations)
- [ ] Controller created (index with filters, store/update with validation, destroy)
- [ ] Route registered in api.php (apiResource inside auth:sanctum group)
- [ ] API types + fetch functions in api.ts
- [ ] Page component with Form + List + Search + Filters
- [ ] navItems + Route in App.tsx
- [ ] `npx tsc -b --noEmit` passes clean
- [ ] `php artisan migrate` runs clean (manual step, not automated)

## What NOT to add

- No shared CRUD wrapper component (wait for 3+ identical page layouts)
- No Factory/Seeder for the new model unless user explicitly asks
- No separate form file (keep inline in the page until it exceeds ~80 lines)
- No Dashboard integration for the new module until user asks (that's a separate concern)
