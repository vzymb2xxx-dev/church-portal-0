# Design Document — Audit Remediation

## Overview

This document describes the technical design for remediating all 23 audit findings across the Church Portal project. The changes span the Laravel 13 backend (PHP 8.4), the React 19 + TypeScript frontend, Docker infrastructure, and CI configuration. The three tiers map directly onto the implementation plan: Tier 1 closes security and data-safety holes immediately, Tier 2 improves engineering quality and correctness, and Tier 3 adds depth through tests, static analysis, and audit trails.

No new external libraries are introduced except `larastan/larastan` (dev-only). All fixes are independently shippable.

---

## Architecture Overview

```
┌──────────────────────────────────────────────────────┐
│                   CI (GitHub Actions)                 │
│  backend job → frontend job → e2e job (sequential)   │
└────────────────────────┬─────────────────────────────┘
                         │
         ┌───────────────┴───────────────┐
         ▼                               ▼
┌─────────────────┐             ┌─────────────────────┐
│  Laravel 13 API │             │  React 19 SPA       │
│  PHP 8.4        │◄── REST ───►│  TypeScript strict  │
│  Docker/MySQL   │             │  Vite + Tailwind v4 │
│  Sanctum auth   │             │  React.lazy chunks  │
└────────┬────────┘             └─────────────────────┘
         │
    ┌────┴────────────────────────────────────────┐
    │ Middleware stack (global, ordered)           │
    │  SecurityHeaders → Authenticate → Policies  │
    └─────────────────────────────────────────────┘
```


---

## Tier 1 — Immediate Security & Data Safety

### 1 & 2: Git Untracking (ngrok.yml, pastor-files/)

**Approach:** Untrack-only — no history rewrite. Two `git rm --cached` operations followed by `.gitignore` additions.

```
.gitignore additions:
  ngrok.yml
  pastor-files/
```

No code changes required. The local files remain on disk. History rewrite (BFG/filter-repo) is out of scope per spec constraints.

**Files changed:** `.gitignore`

---

### 3: Notification IDOR Fix

**Problem:** `NotificationController` uses route-model binding (`Notification $notification`), which resolves globally — any authenticated user can act on any notification ID.

**Design:** Replace route-model binding with explicit user-scoped queries. Change route parameters from `{notification}` to `{id}`.

```php
// NotificationController.php
public function markAsRead(Request $request, $id): JsonResponse
{
    $notification = $request->user()->notifications()->findOrFail($id);
    $notification->update(['read_at' => now()]);
    return response()->json(['read' => true]);
}

public function destroy(Request $request, $id): JsonResponse
{
    $request->user()->notifications()->findOrFail($id)->delete();
    return response()->json(['message' => 'Notification deleted']);
}
```

```php
// routes/api.php
Route::patch('/notifications/{id}/read', [NotificationController::class, 'markAsRead']);
Route::delete('/notifications/{id}',      [NotificationController::class, 'destroy']);
```

`findOrFail()` on the scoped relation returns 404 if the record doesn't belong to the authenticated user — no information leak about existence.

**Files changed:** `backend/app/Http/Controllers/NotificationController.php`, `backend/routes/api.php`


---

### 4: Login Rate Limiting

**Design:** Two-layer throttle. The route gets `throttle:5,1` (5 requests per minute per IP) as a fast-fail. A named rate limiter in `AppServiceProvider` adds per-email keying to also throttle distributed attacks against a single account.

```php
// AppServiceProvider.php — boot()
RateLimiter::for('login', function (Request $request) {
    return Limit::perMinute(5)->by($request->ip() . '|' . $request->input('email', ''));
});

// routes/api.php
Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:login');
```

The named limiter supersedes the raw `throttle:5,1` shorthand; only one middleware registration is needed.

**Files changed:** `backend/app/Providers/AppServiceProvider.php`, `backend/routes/api.php`

---

### 5: Security Headers Middleware

**Design:** New `SecurityHeadersMiddleware` class sets five headers on every response. HSTS is conditional on HTTPS to avoid breaking local HTTP dev.

```php
// backend/app/Http/Middleware/SecurityHeaders.php
class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);
        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('X-Frame-Options', 'DENY');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->headers->set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
        if ($request->isSecure()) {
            $response->headers->set(
                'Strict-Transport-Security',
                'max-age=31536000; includeSubDomains; preload'
            );
        }
        return $response;
    }
}
```

Registered as a global middleware via `bootstrap/app.php → withMiddleware → append()` so it runs on every API response, including unauthenticated routes.

**Files changed:** `backend/app/Http/Middleware/SecurityHeaders.php` (new), `backend/bootstrap/app.php`

---

### 6: Dockerfile Non-Root User

**Design:** Add `groupadd`/`useradd` and `chown` before `ENTRYPOINT`, then `USER app`. Dev bind-mount note: on Linux the host directory ownership must match; on Windows/macOS Docker Desktop, the volume is owned by the container user automatically.

```dockerfile
RUN groupadd -r app && useradd -r -g app -d /var/www/html -s /bin/bash app \
    && mkdir -p storage/framework/{sessions,views,cache} storage/logs bootstrap/cache \
    && chown -R app:app /var/www/html
USER app
```

**Files changed:** `backend/Dockerfile`

---

### 7: APP_DEBUG docker-compose.yml

**Design:** Replace the hardcoded `"true"` string with shell-parameter expansion that defaults to `false`.

```yaml
# docker-compose.yml
environment:
  APP_DEBUG: ${APP_DEBUG:-false}
```

**Files changed:** `docker-compose.yml`


---

## Tier 2 — Engineering Quality

### 8: TypeScript Strict Mode

**Design:** Add `"strict": true` to `compilerOptions` in `frontend/tsconfig.app.json`. Then run `npx tsc --noEmit` and fix all resulting errors in one pass. No `as any` suppression is permitted; every fix must use `?.`, `??`, explicit type guards, or proper type annotations.

```json
// frontend/tsconfig.app.json — compilerOptions additions
"strict": true,
"noUnusedLocals": true,
"noUnusedParameters": true,
"noFallthroughCasesInSwitch": true
```

Common error categories to address:
- `localStorage.getItem()` returning `string | null` — guard with `?? ''` or null check
- API response fields typed as `string` but potentially `null` — add `| null` to interfaces or use `?.`
- Event handler params typed as `any` — add explicit `React.ChangeEvent<HTMLInputElement>` etc.
- `useRef<T>(null)` — use `.current!` with narrowing guard or check before access

**Files changed:** `frontend/tsconfig.app.json`, all frontend source files with type errors

---

### 9: React.lazy + Suspense Code Splitting

**Design:** Replace all 22 static page imports in `App.tsx` with `React.lazy()`. Since pages use named exports, each lazy call needs the `.then(m => ({ default: m.ComponentName }))` adapter. Each route is wrapped in `<Suspense>` with a skeleton fallback. The `ErrorBoundary` (Req 14) wraps inside Suspense so errors after load are also caught.

```tsx
// App.tsx — pattern for each page
const Dashboard = lazy(() =>
  import('./pages/Dashboard').then(m => ({ default: m.Dashboard }))
)

// Route pattern
<Route path="/dashboard" element={
  <Suspense fallback={<Skeleton className="h-96 w-full" />}>
    <ErrorBoundary>
      <Dashboard />
    </ErrorBoundary>
  </Suspense>
} />
```

Vite automatically splits each dynamic import into a separate chunk. No `vite.config.ts` change is needed.

**Files changed:** `frontend/src/App.tsx`

---

### 10: Server-Side Pagination

**Design:** All 12 controller `index()` methods that call `->get()` are updated to call `->paginate()`. The `per_page` parameter is read from the request, defaulting to 50 and capped at 200. The response shape changes from a bare array to `{ data: [...], meta: { current_page, last_page, total } }`.

```php
// Pattern applied to every index() method
$perPage = min($request->integer('per_page', 50), 200);
$page = $query->paginate($perPage);
return response()->json([
    'data' => $page->getCollection()->map(fn ($item) => $this->payload($item)),
    'meta' => [
        'current_page' => $page->currentPage(),
        'last_page'    => $page->lastPage(),
        'total'        => $page->total(),
    ],
]);
```

**Frontend adaptation:** The list-fetch functions in `api.ts` update their return types to `{ data: T[], meta: PaginationMeta }`. Page components read from `.data` and can optionally render pagination controls using `.meta`.

```typescript
// api.ts — updated interface
interface PaginatedResponse<T> {
  data: T[]
  meta: { current_page: number; last_page: number; total: number }
}
```

**Files changed:** 12 controller files, `frontend/src/lib/api.ts`, affected page components


---

### 11: N+1 Query Fixes

**Design:** Four controllers have N+1 patterns. Each is fixed by batching queries before the map loop.

**MemberController:**
```php
// Eager-load all relations used by profilePayload()
$members = $query->with([
    'group', 'household', 'leader',
    'growthLogs' => fn ($q) => $q->latest()->limit(1),
])->paginate($perPage);

// Batch attendance: single query keyed by member_id
$memberIds = $members->pluck('id');
$attendance = DB::table('event_member')
    ->whereIn('member_id', $memberIds)
    ->get()
    ->groupBy('member_id');
// Pass $attendance into profilePayload() instead of calling attendedEvents() per member
```

**GroupController:**
```php
$groupIds = $groups->pluck('id');
$attendance = DB::table('event_member')
    ->join('events', 'event_member.event_id', '=', 'events.id')
    ->whereIn('events.group_id', $groupIds)
    ->where('events.date', '>=', now()->subWeeks(4))
    ->get()->groupBy('group_id'); // one query for all groups
```

**FundController:**
```php
$fundIds = $funds->pluck('id');
$contributions = FundTransaction::whereIn('fund_id', $fundIds)
    ->where('type', 'contribution')
    ->selectRaw('fund_id, SUM(amount) as total')
    ->groupBy('fund_id')->pluck('total', 'fund_id'); // one query total
$withdrawals  = FundTransaction::whereIn('fund_id', $fundIds)
    ->where('type', 'withdrawal')
    ->selectRaw('fund_id, SUM(amount) as total')
    ->groupBy('fund_id')->pluck('total', 'fund_id'); // one query total
```

**BudgetController:** Same pattern — aggregate expenses per `budget_id` in one query.

**Files changed:** `MemberController.php`, `GroupController.php`, `FundController.php`, `BudgetController.php`

---

### 12: Database Indexes Migration

**Design:** A single new migration adds indexes on all frequently-filtered columns across six tables.

```php
// Migration class: AddIndexesForFilteredColumns
public function up(): void
{
    Schema::table('members', function (Blueprint $t) {
        $t->index(['group_id', 'leader_id', 'household_id', 'status', 'growth_stage']);
    });
    Schema::table('giving_records', function (Blueprint $t) {
        $t->index(['member_id', 'event_id', 'fund_id', 'group_id', 'status', 'given_at']);
    });
    Schema::table('notifications', function (Blueprint $t) {
        $t->index(['user_id', 'read_at']);
    });
    Schema::table('prayer_requests', function (Blueprint $t) {
        $t->index(['status', 'category', 'priority']);
    });
    Schema::table('service_assignments', function (Blueprint $t) {
        $t->index(['event_id', 'ministry_id', 'member_id', 'status']);
    });
    Schema::table('growth_logs', function (Blueprint $t) {
        $t->index('member_id');
    });
}
```

The migration is compatible with both SQLite (test) and MySQL (production) because `Blueprint::index()` is database-agnostic in Laravel.

**Files changed:** new migration in `backend/database/migrations/`


---

### 13: Sanctum Token Expiration

**Design:** Change the hardcoded `null` to an env-driven value. Sanctum's built-in token pruning activates automatically when `expiration` is a positive integer.

```php
// backend/config/sanctum.php
'expiration' => env('SANCTUM_EXPIRATION', null),
```

```dotenv
# backend/.env.example
# Token expiry in minutes. Recommended: 2592000 (30 days) for production.
SANCTUM_EXPIRATION=2592000
```

**Files changed:** `backend/config/sanctum.php`, `backend/.env.example`

---

### 14: ErrorBoundary Component

**Design:** A React class component in `frontend/src/lib/ErrorBoundary.tsx`. Class components are required because `getDerivedStateFromError` has no Hook equivalent. The fallback UI displays the error message and a reload button.

```tsx
// frontend/src/lib/ErrorBoundary.tsx
import { Component, ReactNode } from 'react'

interface Props { children: ReactNode }
interface State { hasError: boolean; message: string }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center gap-4 p-8 text-center">
          <p className="font-medium text-red-600">Something went wrong.</p>
          <p className="text-sm text-gray-500">{this.state.message}</p>
          <button
            type="button"
            className="rounded-lg bg-primary px-4 py-2 text-sm text-white"
            onClick={() => {
              this.setState({ hasError: false, message: '' })
              window.location.reload()
            }}
          >
            Reload
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
```

Each lazy route in `App.tsx` is wrapped `<Suspense><ErrorBoundary>…</ErrorBoundary></Suspense>`.

**Files changed:** `frontend/src/lib/ErrorBoundary.tsx` (new), `frontend/src/App.tsx`

---

### 15: Catch-All 404 Route

**Design:** Add a `<Route path="*">` as the last child inside the Shell layout route. It renders an inline component with a "Page not found" message and a `<NavLink>` back to `/dashboard`.

```tsx
// App.tsx — last child of <Route path="/" element={<Shell />}>
<Route path="*" element={
  <div className="flex flex-col items-center justify-center gap-4 p-16 text-center">
    <p className="text-6xl font-bold text-gray-200">404</p>
    <p className="text-lg font-medium">Page not found</p>
    <NavLink to="/dashboard" className="text-primary hover:underline text-sm">
      Go to Dashboard
    </NavLink>
  </div>
} />
```

React Router matches routes in order; the `*` pattern only fires when nothing else matches.

**Files changed:** `frontend/src/App.tsx`


---

### 16: GitHub Actions CI

**Design:** Three jobs in `.github/workflows/ci.yml` — `backend`, `frontend`, and `e2e`. The `e2e` job has `needs: [backend, frontend]`. The backend job uses `phpunit.xml`'s pre-configured SQLite in-memory connection, so no MySQL service container is required for unit/feature tests.

```yaml
# .github/workflows/ci.yml (structure)
name: CI
on:
  push:    { branches: [master] }
  pull_request: { branches: [master] }

jobs:
  backend:
    runs-on: ubuntu-latest
    defaults: { run: { working-directory: backend } }
    steps:
      - uses: actions/checkout@v4
      - uses: shivammathur/setup-php@v2
        with: { php-version: '8.4', extensions: swoole, coverage: none }
      - uses: ramsey/composer-install@v3
      - run: ./vendor/bin/pint --test
      - run: ./vendor/bin/phpstan analyse       # Req 20
      - run: php artisan test

  frontend:
    runs-on: ubuntu-latest
    defaults: { run: { working-directory: frontend } }
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '22', cache: 'npm', cache-dependency-path: frontend/package-lock.json }
      - run: npm ci
      - run: npm run lint
      - run: npx tsc --noEmit
      - run: npm run build

  e2e:
    runs-on: ubuntu-latest
    needs: [backend, frontend]
    steps:
      # ... Playwright setup steps
```

**Files changed:** `.github/workflows/ci.yml` (new)

---

## Tier 3 — Depth Improvements

### 17: Backend Feature Tests

**Design:** Three test files under `tests/Feature/`. All use `RefreshDatabase` trait and the SQLite in-memory connection from `phpunit.xml`.

**Test inventory:**

| File | Scenarios |
|------|-----------|
| `AuthTest.php` | Login success (token + user payload), inactive user → 403, wrong password → 401 |
| `GivingRecordTest.php` | Create (authorized role), approve pending, reject pending, double-approve → 422, unauthorized → 403 |
| `SettingsTest.php` | `reset-church` → 403 for non-admin, `load-demo-data` → 403 for non-admin |

**Files changed:** `backend/tests/Feature/AuthTest.php` (new), `backend/tests/Feature/GivingRecordTest.php` (new), `backend/tests/Feature/SettingsTest.php` (new)

---

### 18: Form Requests

**Design:** One `FormRequest` subclass per resource controller. Each lives in `app/Http/Requests/`. The `authorize()` method returns `true` (authorization handled by Policies from Req 19). The `rules()` method returns the canonical rule array. For `PATCH` requests, Laravel only validates keys present in the payload when using `sometimes` or when the FormRequest's `$stopOnFirstFailure` is not set — this is the default behavior for `PATCH`/`PUT` when fields are absent.

**Naming convention:** `{Resource}Request` — e.g., `MemberRequest`, `GivingRecordRequest`, `FundRequest`.

```php
// Example: app/Http/Requests/MemberRequest.php
class MemberRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'name'         => ['required', 'string', 'max:255'],
            'email'        => ['nullable', 'email', 'max:255'],
            'phone'        => ['nullable', 'string', 'max:50'],
            'status'       => ['required', 'in:visitor,attendee,member'],
            'growth_stage' => ['required', 'in:new,connected,growing,serving,leader_ready'],
            'group_id'     => ['nullable', 'exists:groups,id'],
            'leader_id'    => ['nullable', 'exists:members,id'],
            'household_id' => ['nullable', 'exists:households,id'],
        ];
    }
}
```

Controllers replace `$request->validate([...])` with `MemberRequest $request` in the signature and `$request->validated()` for input.

**Files changed:** `app/Http/Requests/*.php` (new, one per resource), all affected controllers


---

### 19: Laravel Policies

**Design:** One Policy class per resource that has scattered `hasAnyRole()` or route-level `role:` checks. Policies are auto-discovered by Laravel when placed in `app/Policies/` and named `{Model}Policy`.

**Policy inventory:**

| Policy | Methods |
|--------|---------|
| `GivingRecordPolicy` | `viewAny`, `create`, `approve`, `reject`, `delete` |
| `MemberPolicy` | `viewAny`, `create`, `update`, `delete` |
| `UserPolicy` | `viewAny`, `create`, `update`, `delete` |
| `FundPolicy` | `viewAny`, `create`, `update`, `delete` |
| `BudgetPolicy` | `viewAny`, `create`, `update`, `delete` |
| `SettingsPolicy` | `reset`, `loadDemo` |

```php
// Example: app/Policies/GivingRecordPolicy.php
class GivingRecordPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff']);
    }
    public function approve(User $user, GivingRecord $record): bool
    {
        return $user->hasAnyRole(['super_admin', 'head_pastor', 'finance_staff']);
    }
}

// In controller
public function approve(Request $request, GivingRecord $record): JsonResponse
{
    $this->authorize('approve', $record);
    // ...
}
```

Route-level `role:` middleware is removed from routes that are now fully covered by a Policy gate to eliminate double-authorization.

**Files changed:** `app/Policies/*.php` (new), affected controllers, `routes/api.php`

---

### 20: Larastan Static Analysis

**Design:** Install as a dev dependency. Configuration in `backend/phpstan.neon` sets level 5, targets `app/`, and includes the Larastan extension. Added as a CI step in the backend job.

```neon
# backend/phpstan.neon
includes:
    - vendor/larastan/larastan/extension.neon
parameters:
    level: 5
    paths:
        - app/
    checkMissingIterableValueType: false
    reportUnmatchedIgnoredErrors: true
```

```bash
composer require --dev larastan/larastan
```

**Files changed:** `backend/composer.json`, `backend/phpstan.neon` (new), `.github/workflows/ci.yml`

---

### 21: AbortController in API Layer

**Design:** Two-layer change. First, `request()` in `api.ts` accepts an optional `signal` in `opts` (it already accepts `RequestInit`, so this is already supported — callers just need to pass it). Second, each list-fetch function adds an explicit `signal?: AbortSignal` parameter and threads it into the `opts` object. Third, page components use a `useRef<AbortController>` to cancel the previous fetch before starting a new one.

```typescript
// api.ts — updated fetchMembers signature (pattern for all list fetches)
export async function fetchMembers(
  token: string,
  params?: Record<string, string>,
  signal?: AbortSignal
): Promise<PaginatedResponse<Member>> {
  const qs = params ? '?' + new URLSearchParams(params) : ''
  return request<PaginatedResponse<Member>>(`/api/members${qs}`, {
    headers: headers(token),
    signal,
  })
}

// Page component pattern
const abortRef = useRef<AbortController | null>(null)

const load = useCallback(async () => {
  abortRef.current?.abort()
  const ac = new AbortController()
  abortRef.current = ac
  try {
    const result = await fetchMembers(token, filters, ac.signal)
    setMembers(result.data)
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return
    setError(err instanceof Error ? err.message : 'Failed to load')
  }
}, [token, filters])
```

**Files changed:** `frontend/src/lib/api.ts`, affected page components


---

### 22: Soft Deletes for Financial Tables

**Design:** A new migration adds `deleted_at` nullable timestamp to `giving_records`, `fund_transactions`, and `expenses`. The three Eloquent models add `use SoftDeletes`. The `FundController::summary()` and `BudgetController::summary()` aggregate queries add `->withTrashed()` so soft-deleted records still count toward financial totals for audit accuracy.

```php
// Migration: AddSoftDeletesToFinancialTables
public function up(): void
{
    Schema::table('giving_records',    fn (Blueprint $t) => $t->softDeletes());
    Schema::table('fund_transactions', fn (Blueprint $t) => $t->softDeletes());
    Schema::table('expenses',          fn (Blueprint $t) => $t->softDeletes());
}

// Model addition (all three models)
use Illuminate\Database\Eloquent\SoftDeletes;
class GivingRecord extends Model
{
    use SoftDeletes;
    // ...
}

// FundController::summary() — include soft-deleted in totals
$contributions = FundTransaction::withTrashed()
    ->whereIn('fund_id', $fundIds)
    ->where('type', 'contribution')
    ->selectRaw('fund_id, SUM(amount) as total')
    ->groupBy('fund_id')->pluck('total', 'fund_id');
```

**Files changed:** new migration, `GivingRecord.php`, `FundTransaction.php`, `Expense.php`, `FundController.php`, `BudgetController.php`

---

### 23: Narrow CORS Allowed Origins

**Design:** Replace the wildcard `https://.*\.vercel\.app` pattern with two env-driven values. `array_filter` removes `null` entries when a variable isn't set, preventing empty-string matches.

```php
// backend/config/cors.php
'allowed_origins' => [env('FRONTEND_URL', 'http://localhost:5173')],
'allowed_origins_patterns' => array_filter([
    env('VERCEL_PREVIEW_PATTERN'), // null when unset → filtered out
]),
```

```dotenv
# backend/.env.example
# Exact production frontend URL (required in production)
FRONTEND_URL=https://church-portal.vercel.app
# Optional: allow preview deployments for this specific project only
# VERCEL_PREVIEW_PATTERN=https://church-portal-[a-z0-9-]+\.vercel\.app
```

When `VERCEL_PREVIEW_PATTERN` is not set, `array_filter([null])` returns `[]` — no wildcard is active.

**Files changed:** `backend/config/cors.php`, `backend/.env.example`


---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

**Property reflection summary:** The prework identified 10 behavioral properties across the 23 requirements. After reflection:
- Properties 1 and 2 (Notification IDOR PATCH and DELETE) are structurally identical — consolidated into one ownership property.
- Properties for pagination per_page cap (Req 10.1 and 10.3) are merged into one invariant covering both the shape and the cap.
- Soft-delete visibility (Req 22.3) and soft-delete totals (Req 22.4) are kept separate — they test different behaviors (exclusion vs. inclusion).
- The remaining properties are each distinct and non-redundant.

---

### Property 1: Notification Ownership Isolation

*For any* authenticated user A and any notification that belongs to user B (where A ≠ B), any attempt by A to read or delete that notification via its ID SHALL return HTTP 404 — regardless of whether the notification ID is valid, sequential, or guessable.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4**

---

### Property 2: Security Headers Universality

*For any* HTTP request sent to any API endpoint — authenticated or unauthenticated, successful or error-producing — the response SHALL contain all four mandatory security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) with their specified values.

**Validates: Requirements 5.1, 5.2, 5.3, 5.4**

---

### Property 3: Paginated Response Shape Invariant

*For any* index endpoint and *for any* `per_page` parameter value supplied by the client, the response SHALL contain a `data` array and a `meta` object with `current_page`, `last_page`, and `total` fields, and the number of items in `data` SHALL never exceed `min(requested_per_page, 200)`.

**Validates: Requirements 10.1, 10.2, 10.3**

---

### Property 4: Token Expiration Enforcement

*For any* API token with a creation timestamp T and an expiration configured to E minutes, a request authenticated with that token at time T + E + ε SHALL be rejected with HTTP 401, while the same token at time T + E - ε SHALL be accepted — regardless of the token's content or the endpoint called.

**Validates: Requirements 13.3**

---

### Property 5: Catch-All Route Coverage

*For any* URL path that does not match a defined route in the application's route tree, the React Router SHALL render the 404 route element, displaying "Page not found" and a navigation link to `/dashboard`.

**Validates: Requirements 15.1, 15.2, 15.3**

---

### Property 6: PATCH Partial Validation Soundness

*For any* resource endpoint that accepts PATCH and *for any* non-empty subset S of the resource's optional fields, a PATCH payload containing only the fields in S with valid values SHALL pass FormRequest validation — the absence of fields not in S SHALL NOT cause a validation error.

**Validates: Requirements 18.4**

---

### Property 7: Role-Based Authorization Universality

*For any* endpoint protected by a Laravel Policy and *for any* authenticated user whose role is not in that Policy's allowed set, the response SHALL be HTTP 403 — regardless of the resource ID, request payload, or HTTP method used.

**Validates: Requirements 19.4**

---

### Property 8: Soft-Delete Exclusion from Standard Queries

*For any* financial record (giving record, fund transaction, or expense) that has been deleted via the API, that record SHALL have a non-null `deleted_at` value in the database AND SHALL NOT appear in any standard (non-`withTrashed`) query result for its resource type.

**Validates: Requirements 22.2, 22.3**

---

### Property 9: Soft-Delete Inclusion in Financial Summaries

*For any* set of financial records that includes soft-deleted entries, the summary totals returned by `FundController::summary()` and `BudgetController::summary()` SHALL equal the sum of all records — including those with a non-null `deleted_at` — so that historical financial summaries remain accurate after deletion.

**Validates: Requirements 22.4**


---

## Data Models

### New / Modified Backend Models

| Model | Change |
|-------|--------|
| `GivingRecord` | Add `use SoftDeletes` |
| `FundTransaction` | Add `use SoftDeletes` |
| `Expense` | Add `use SoftDeletes` |

### New Backend Classes

| Class | Path | Purpose |
|-------|------|---------|
| `SecurityHeaders` | `app/Http/Middleware/SecurityHeaders.php` | Global response headers |
| `MemberRequest` | `app/Http/Requests/MemberRequest.php` | Member validation |
| `GivingRecordRequest` | `app/Http/Requests/GivingRecordRequest.php` | Giving record validation |
| `FundRequest` | `app/Http/Requests/FundRequest.php` | Fund validation |
| `BudgetRequest` | `app/Http/Requests/BudgetRequest.php` | Budget validation |
| `GroupRequest` | `app/Http/Requests/GroupRequest.php` | Group validation |
| `EventRequest` | `app/Http/Requests/EventRequest.php` | Event validation |
| `PrayerRequestRequest` | `app/Http/Requests/PrayerRequestRequest.php` | Prayer request validation |
| `HouseholdRequest` | `app/Http/Requests/HouseholdRequest.php` | Household validation |
| `MinistryRequest` | `app/Http/Requests/MinistryRequest.php` | Ministry validation |
| `ServiceAssignmentRequest` | `app/Http/Requests/ServiceAssignmentRequest.php` | Assignment validation |
| `UserRequest` | `app/Http/Requests/UserRequest.php` | User validation |
| `GivingRecordPolicy` | `app/Policies/GivingRecordPolicy.php` | Financial authorization |
| `MemberPolicy` | `app/Policies/MemberPolicy.php` | Member authorization |
| `UserPolicy` | `app/Policies/UserPolicy.php` | User management authorization |
| `FundPolicy` | `app/Policies/FundPolicy.php` | Fund authorization |
| `BudgetPolicy` | `app/Policies/BudgetPolicy.php` | Budget authorization |
| `SettingsPolicy` | `app/Policies/SettingsPolicy.php` | Settings authorization |

### New Frontend Classes

| Class | Path | Purpose |
|-------|------|---------|
| `ErrorBoundary` | `frontend/src/lib/ErrorBoundary.tsx` | Render error catching |
| `PaginatedResponse<T>` | `frontend/src/lib/api.ts` | Typed paginated response shape |

---

## Error Handling

| Scenario | Response |
|----------|----------|
| Notification owned by another user | 404 (no information leak) |
| Login throttled (>5/min per IP+email) | 429 |
| Policy rejects unauthorized role | 403 |
| FormRequest validation fails | 422 with `errors` object |
| Token expired | 401 (Sanctum default) |
| React render error in page | ErrorBoundary fallback + Reload button |
| Unknown URL path | 404 route element + Dashboard link |
| Aborted fetch request | Silently discarded (no error state) |

---

## Key Implementation Constraints

1. **Git operations are untrack-only** — no history rewrite (`git filter-repo`, BFG) for items 1 and 2.
2. **TypeScript strict errors fixed in one pass** — no `as any` suppressions; all fixes use proper narrowing.
3. **CI uses SQLite in-memory** — `phpunit.xml` is already configured; feature tests must not require a MySQL container.
4. **Larastan level 5** — start at level 1 if needed, increment; zero errors required at level 5 before CI merge.
5. **`array_filter` on CORS patterns** — prevents `null` from becoming an empty-string match when env vars are unset.
6. **Pagination `per_page` cap at 200** — enforced in every controller with `min($request->integer('per_page', 50), 200)`.
7. **`withTrashed()` in financial summaries** — soft-deleted records count toward fund/budget totals for audit compliance.
