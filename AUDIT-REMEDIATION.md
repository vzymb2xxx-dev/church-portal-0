# Audit Remediation Spec — All 23 Recommendations

Each item has: the problem, the fix (with file paths and code), and an effort estimate.

---

## TIER 1 — Immediate (security / data safety)

### 1. Remove ngrok authtoken from `ngrok.yml`, rotate, gitignore

**Problem:** `ngrok.yml` contains a live authtoken (`2SIrKAryGhS...`) and is git-tracked. Anyone with repo access can use it.

**Fix:**
```bash
# 1. Rotate the token at https://dashboard.ngrok.com/get-started/your-authtoken
# 2. Remove from git tracking (keeps local file)
git rm --cached ngrok.yml
# 3. Add to .gitignore
echo "ngrok.yml" >> .gitignore
# 4. Scrub from history (optional but recommended)
# Use git filter-repo or BFG Repo-Cleaner
```

**Effort:** 5 min (+ history scrub if desired)

---

### 2. Remove `pastor-files/` from git tracking

**Problem:** Church governance docs (.docx), member photos (Facebook filenames), logos are git-tracked. Sensitive church data in a code repo.

**Fix:**
```bash
git rm -r --cached pastor-files/
echo "pastor-files/" >> .gitignore
```

**Effort:** 1 min

---

### 3. Notification IDOR — add ownership check

**Problem:** `NotificationController::markAsRead()` and `destroy()` use route-model binding with no ownership check. Any authenticated user can read/delete any other user's notification by guessing the ID.

**File:** `backend/app/Http/Controllers/NotificationController.php`

**Fix:** Replace route-model binding with explicit user-scoped query:
```php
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

**Route change** in `backend/routes/api.php`:
```php
// Before:
Route::patch('/notifications/{notification}/read', [NotificationController::class, 'markAsRead']);
Route::delete('/notifications/{notification}', [NotificationController::class, 'destroy']);

// After (drop route-model binding):
Route::patch('/notifications/{id}/read', [NotificationController::class, 'markAsRead']);
Route::delete('/notifications/{id}', [NotificationController::class, 'destroy']);
```

`findOrFail()` returns 404 if the ID doesn't belong to the user — no information leak.

**Effort:** 10 min

---

### 4. Add throttle middleware to `/login`

**Problem:** `POST /api/login` has no rate limiting. Brute-force is trivial.

**File:** `backend/routes/api.php` (line 27)

**Fix:**
```php
// Before:
Route::post('/login', [AuthController::class, 'login']);

// After:
Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:5,1'); // 5 attempts per minute per IP
```

For production, consider a stricter limiter:
```php
// In app/Providers/AppServiceProvider.php boot():
RateLimiter::for('login', function (Request $request) {
    return Limit::perMinute(5)->by($request->ip().'|'.$request->input('email'));
});

// Then in routes:
Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:login');
```

**Effort:** 5 min (basic) / 15 min (per-email limiter)

---

### 5. Add security headers middleware

**Problem:** Zero HSTS, CSP, X-Frame-Options, X-Content-Type-Options on any API response.

**File:** `backend/app/Http/Middleware/SecurityHeaders.php` (new)

**Fix:**
```php
<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

class SecurityHeaders
{
    public function handle(Request $request, Closure $next)
    {
        $response = $next($request);

        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('X-Frame-Options', 'DENY');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->headers->set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');

        if ($request->isSecure()) {
            $response->headers->set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
        }

        return $response;
    }
}
```

Register in `backend/bootstrap/app.php`:
```php
->withMiddleware(function (Middleware $middleware) {
    $middleware->append(\App\Http\Middleware\SecurityHeaders::class);
})
```

**Note:** In Level 3 compose (Caddy), these headers are also set at the proxy level. The middleware covers the direct-API-access case (e.g., mobile PWA hitting the backend directly).

**Effort:** 10 min

---

### 6. Add `USER` directive to Dockerfile (non-root)

**Problem:** Container runs as root. Octane/Swoole process runs as root.

**File:** `backend/Dockerfile` (dev) and `backend/Dockerfile.prod` (already created)

**Fix for `backend/Dockerfile`:**
```dockerfile
# Add before ENTRYPOINT:
RUN groupadd -r app && useradd -r -g app -d /var/www/html -s /bin/bash app \
    && mkdir -p storage/framework/{sessions,views,cache} storage/logs bootstrap/cache \
    && chown -R app:app /var/www/html

USER app
```

**Note:** The bind mount in dev (`./backend:/var/www/html`) may override ownership. For dev, either:
- Run `chown -R app:app ./backend` on host (Linux), or
- Keep root in dev but always use `Dockerfile.prod` for staging/prod (already non-root).

**Effort:** 5 min (prod) / 15 min (dev, if needed)

---

### 7. Set `APP_DEBUG=false` in `docker-compose.yml`

**Problem:** `APP_DEBUG=true` is hardcoded in `docker-compose.yml`. Stack traces exposed.

**File:** `docker-compose.yml`

**Fix:**
```yaml
# Before:
environment:
  APP_DEBUG: "true"

# After:
environment:
  APP_DEBUG: ${APP_DEBUG:-false}
```

Devs who want debug output set `APP_DEBUG=true` in their local `.env` file (gitignored).

**Effort:** 1 min

---

## TIER 2 — Short-term (engineering quality)

### 8. Enable TypeScript `strict` mode

**Problem:** `tsconfig.app.json` doesn't set `"strict": true`. Null safety, implicit-any checks, and 5 other safety checks are all disabled.

**File:** `frontend/tsconfig.app.json`

**Fix:**
```json
{
  "compilerOptions": {
    // ... existing options ...
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  }
}
```

**Then:** Run `npx tsc --noEmit` and fix resulting errors. Expect:
- Nullable fields from API responses that aren't handled (`.?` or guards)
- Event handler params that need explicit types
- Possible null reference on `localStorage.getItem()` (returns `string | null`)
- `e.target.value as any` at `EconomicalDeptPage.tsx:1420` → proper type
- React refs that may be null (`useRef<HTMLDialogElement>(null)` → `.current!` or guard)

**Strategy:** Enable `strictNullChecks` first (highest value), then `strict` after fixing the batch.

**Effort:** 2–4 hours (depending on error count)

---

### 9. Add `React.lazy` + `Suspense` for route-level code splitting

**Problem:** All 22 pages are statically imported in `App.tsx` (lines 1–38). The entire app ships in one bundle. No `React.lazy`, no `Suspense`.

**File:** `frontend/src/App.tsx`

**Fix:** Replace static imports with lazy imports:
```tsx
import { lazy, Suspense } from 'react'
import { Skeleton } from './lib/ui'

const Dashboard = lazy(() => import('./pages/Dashboard').then(m => ({ default: m.Dashboard })))
const MembersPage = lazy(() => import('./pages/MembersPage').then(m => ({ default: m.MembersPage })))
const GroupsPage = lazy(() => import('./pages/GroupsPage').then(m => ({ default: m.GroupsPage })))
// ... etc for all 22 pages

// Wrap routes:
<Routes>
  <Route path="/" element={<Shell />}>
    <Route index element={
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Dashboard />
      </Suspense>
    } />
    <Route path="/members" element={
      <Suspense fallback={<Skeleton className="h-96" />}>
        <MembersPage />
      </Suspense>
    } />
    {/* ... */}
  </Route>
</Routes>
```

**Note:** Named exports require the `.then(m => ({ default: m.X }))` wrapper since `React.lazy` expects a default export. Alternatively, add `export default` to each page.

**Effort:** 30 min

---

### 10. Add `->paginate()` to all `index()` endpoints

**Problem:** Every `index()` calls `->get()` returning all records (33 instances found). Won't scale.

**Files affected** (controllers with `index()` returning `->get()`):
- `MemberController.php:31`
- `GroupController.php:20`
- `EventController.php:38`
- `HouseholdController.php:23`
- `PrayerRequestController.php:63`
- `MinistryController.php:19`
- `GivingRecordController.php:87`
- `FundController.php:24`
- `BudgetController.php:25`
- `ServiceAssignmentController.php:36`
- `UserController.php:16` — `User::latest()->get()` (no query builder, no filter, no limit)
- `DiscipleshipController.php:14` — lessons list (small, bounded — may not need pagination)

**Fix pattern** (per controller):
```php
// Before:
return response()->json($query->get()->map(fn (Member $m) => $this->profilePayload($m, $request, false)));

// After:
$perPage = min($request->integer('per_page', 50), 200);
$page = $query->paginate($perPage);
return response()->json([
    'data' => $page->getCollection()->map(fn (Member $m) => $this->profilePayload($m, $request, false)),
    'meta' => [
        'current_page' => $page->currentPage(),
        'last_page' => $page->lastPage(),
        'total' => $page->total(),
    ],
]);
```

**Frontend changes needed:**
- Each page already has client-side pagination (showCount at 50). For now, API pagination can be added behind a flag — the frontend continues to work if `meta` is present but `data` is an array.
- The cleanest path: add a `?page=` param to the fetch functions, update the list components to fetch on page change instead of slicing client-side.

**Effort:** 3–4 hours (12 controllers + frontend pagination wiring)

---

### 11. Fix N+1 queries with eager loading

**Problem:** Queries inside `->map()` loops — N queries per N items.

**Files and fixes:**

**`MemberController::index()` → `profilePayload()`** (lines 31, 167–207):
```php
// Before:
return response()->json($query->get()->map(fn (Member $m) => $this->profilePayload($m, $request, false)));

// After — eager load everything profilePayload() needs:
$members = $query->with(['group', 'household', 'leader', 'growthLogs' => fn ($q) => $q->latest()->limit(1)])->get();

// Then in profilePayload(), avoid 3 separate attendedEvents() calls:
// Cache the attendance data in a single query per page, not per member.
// If attendedEvents() does a query, batch it:
$memberIds = $members->pluck('id');
$attendance = DB::table('event_member')->whereIn('member_id', $memberIds)->get()->groupBy('member_id');
// Pass $attendance map to profilePayload() instead of calling $member->attendedEvents() 3×
```

**`GroupController::index()` → `groupPayload()`** (lines 20, 55–63):
```php
// Before: raw DB::table query per group in the map
// After: single query for all groups, group by group_id in PHP
$groupIds = $groups->pluck('id');
$attendance = DB::table('event_member')
    ->join('events', 'event_member.event_id', '=', 'events.id')
    ->whereIn('events.group_id', $groupIds)
    ->where('events.date', '>=', now()->subWeeks(4))
    ->get()
    ->groupBy('group_id');
```

**`FundController::index()` → `summary()`** (lines 24, 103–109):
```php
// Before: 2 sum() queries per fund
// After: aggregate in 2 queries total
$fundIds = $funds->pluck('id');
$contributions = FundTransaction::whereIn('fund_id', $fundIds)->where('type', 'contribution')->selectRaw('fund_id, SUM(amount) as total')->groupBy('fund_id')->pluck('total', 'fund_id');
$withdrawals = FundTransaction::whereIn('fund_id', $fundIds)->where('type', 'withdrawal')->selectRaw('fund_id, SUM(amount) as total')->groupBy('fund_id')->pluck('total', 'fund_id');
// Then map in PHP
```

**`BudgetController::index()` → `summary()`** (lines 25, 90–96):
Same pattern — aggregate expenses per budget_id in one query.

**Effort:** 2–3 hours

---

### 12. Add database indexes on filtered FK columns

**Problem:** FK columns and frequently-filtered columns have no explicit indexes. SQLite (test env) doesn't auto-index FKs.

**File:** `backend/database/migrations/` (new migration)

**Fix:**
```php
// 2024_01_01_000100_add_indexes_for_filtered_columns.php
public function up(): void
{
    // Members — filtered on every list endpoint
    Schema::table('members', fn (Blueprint $t) => [
        $t->index('group_id'),
        $t->index('leader_id'),
        $t->index('household_id'),
        $t->index('status'),
        $t->index('growth_stage'),
    ]);

    // Giving records — filtered by status, type, date, member
    Schema::table('giving_records', fn (Blueprint $t) => [
        $t->index('member_id'),
        $t->index('event_id'),
        $t->index('fund_id'),
        $t->index('group_id'),
        $t->index('status'),
        $t->index('given_at'),
    ]);

    // Notifications — queried by user_id + unread scope
    Schema::table('notifications', fn (Blueprint $t) => [
        $t->index('user_id'),
        $t->index('read_at'),
    ]);

    // Prayer requests — filtered by status, category, priority
    Schema::table('prayer_requests', fn (Blueprint $t) => [
        $t->index('status'),
        $t->index('category'),
        $t->index('priority'),
    ]);

    // Service assignments — filtered by event, ministry, member, status
    Schema::table('service_assignments', fn (Blueprint $t) => [
        $t->index('event_id'),
        $t->index('ministry_id'),
        $t->index('member_id'),
        $t->index('status'),
    ]);

    // Growth logs — queried by member_id
    Schema::table('growth_logs', fn (Blueprint $t) => [
        $t->index('member_id'),
    ]);
}
```

**Effort:** 15 min

---

### 13. Set Sanctum token expiration

**Problem:** `config/sanctum.php` `expiration => null`. Tokens never expire.

**File:** `backend/config/sanctum.php` (line 17)

**Fix:**
```php
// Before:
'expiration' => null,

// After:
'expiration' => env('SANCTUM_EXPIRATION', null), // 2592000 = 30 days in production
```

**`backend/.env.example`:**
```
SANCTUM_EXPIRATION=2592000
```

Laravel Sanctum automatically prunes expired tokens on each request when `expiration` is set.

**Effort:** 2 min

---

### 14. Add `ErrorBoundary` component

**Problem:** A render error in any page crashes the entire app with a white screen. Zero `ErrorBoundary` instances.

**File:** `frontend/src/lib/ErrorBoundary.tsx` (new)

**Fix:**
```tsx
import { Component, ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { hasError: boolean; message: string }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center gap-4 p-8 text-center">
          <p className="text-error font-medium">Something went wrong.</p>
          <p className="text-sm text-muted">{this.state.message}</p>
          <button
            type="button"
            className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-text"
            onClick={() => { this.setState({ hasError: false, message: '' }); window.location.reload() }}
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

**In `App.tsx`**, wrap each lazy-loaded route:
```tsx
<Suspense fallback={<Skeleton className="h-96" />}>
  <ErrorBoundary>
    <MembersPage />
  </ErrorBoundary>
</Suspense>
```

Or wrap once around `<Outlet />` in the Shell layout to catch all page errors.

**Effort:** 20 min

---

### 15. Add catch-all 404 route

**Problem:** Unknown URLs render a blank page. No catch-all route.

**File:** `frontend/src/App.tsx` (after line 535, inside the Shell `<Route>`)

**Fix:**
```tsx
{/* Add as the last child route inside <Route path="/" element={<Shell />}> */}
<Route path="*" element={
  <div className="flex flex-col items-center justify-center gap-4 p-16 text-center">
    <p className="text-2xl font-bold text-ink">404</p>
    <p className="text-sm text-muted">Page not found</p>
    <NavLink to="/dashboard" className="text-primary hover:underline">Go to Dashboard</NavLink>
  </div>
} />
```

**Effort:** 5 min

---

### 16. Set up CI (GitHub Actions)

**Problem:** No CI/CD. Lint, tests, and formatting run manually or not at all.

**File:** `.github/workflows/ci.yml` (new)

**Fix:**
```yaml
name: CI

on:
  push:
    branches: [master]
  pull_request:
    branches: [master]

jobs:
  backend:
    runs-on: ubuntu-latest
    defaults: { run: { working-directory: backend } }
    steps:
      - uses: actions/checkout@v4
      - uses: shivammathur/setup-php@v2
        with:
          php-version: '8.4'
          extensions: swoole
          coverage: none
      - uses: ramsey/composer-install@v3
      - run: ./vendor/bin/pint --test
      - run: php artisan test

  frontend:
    runs-on: ubuntu-latest
    defaults: { run: { working-directory: frontend } }
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
          cache-dependency-path: frontend/package-lock.json
      - run: npm ci
      - run: npm run lint
      - run: npx tsc --noEmit
      - run: npm run build

  e2e:
    runs-on: ubuntu-latest
    needs: [backend, frontend]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'npm'
          cache-dependency-path: frontend/package-lock.json
      - name: Start backend
        working-directory: backend
        run: |
          php -r "copy('https://getcomposer.org/installer', 'composer-setup.php');"
          php composer-setup.php --install-dir=/usr/local/bin --filename=composer
          composer install --no-interaction
          cp .env.example .env
          php artisan key:generate
          php artisan migrate --force
          php artisan serve &
      - name: Run Playwright
        working-directory: frontend
        run: |
          npm ci
          npx playwright install --with-deps chromium
          npx playwright test
```

**Note:** E2E job needs a MySQL service container. Add `services:` with MySQL if tests hit the API. Alternatively, configure tests to use SQLite in-memory (already configured in `phpunit.xml`).

**Effort:** 30 min (lint + type-check + build) / 1 hour (+ E2E with MySQL service)

---

## TIER 3 — Medium-term (depth)

### 17. Write backend feature tests

**Problem:** `tests/Feature/` and `tests/Unit/` are both empty. Financial logic has no safety net.

**Priority order:**
1. **Auth tests** — login, logout, invalid credentials, inactive user, role middleware
2. **Giving record tests** — create, approve, reject, double-approve prevention, role gate
3. **Settings tests** — reset-church, load-demo-data, role gate
4. **Member CRUD** — create, update, growth-log creation on stage change, self-reference prevention
5. **Import endpoint** — valid JSON, invalid FK, partial failure

**Example test:**
```php
// tests/Feature/AuthTest.php
public function test_login_returns_token(): void
{
    $user = User::factory()->create([
        'email' => 'test@church.local',
        'password' => bcrypt('password'),
        'is_active' => true,
    ]);

    $response = $this->postJson('/api/login', [
        'email' => 'test@church.local',
        'password' => 'password',
    ]);

    $response->assertOk()
        ->assertJsonStructure(['token', 'user' => ['id', 'name', 'email', 'role']]);
}

public function test_login_rejects_inactive_user(): void
{
    $user = User::factory()->create(['is_active' => false]);

    $response = $this->postJson('/api/login', [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $response->assertForbidden();
}
```

**Effort:** 4–8 hours (full suite) / 1 hour (auth + giving only)

---

### 18. Add Form Requests to eliminate validation duplication

**Problem:** Validation rules are duplicated between `store()` and `update()` in nearly every controller. No `app/Http/Requests/` directory.

**Example for MemberController:**
```php
// app/Http/Requests/MemberRequest.php
class MemberRequest extends FormRequest
{
    public function rules(): array
    {
        $id = $this->route('member')?->id;

        return [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'status' => ['required', 'in:visitor,attendee,member'],
            'growth_stage' => ['required', 'in:new,connected,growing,serving,leader_ready'],
            'group_id' => ['nullable', 'exists:groups,id'],
            'leader_id' => ['nullable', 'exists:members,id', new NotSelf($id)],
            'household_id' => ['nullable', 'exists:households,id'],
        ];
    }
}

// In MemberController:
public function store(MemberRequest $request): JsonResponse
{
    $member = Member::create($request->validated());
    // ...
}
public function update(MemberRequest $request, Member $member): JsonResponse
{
    $member->update($request->validated());
    // ...
}
```

Create one Form Request per controller. The `sometimes` rules for update are eliminated — Laravel only validates present fields when using Form Requests with `PATCH`.

**Effort:** 3–4 hours (12 controllers)

---

### 19. Add Laravel Policies for centralized authorization

**Problem:** Zero Policy classes, zero Gates. Authorization is scattered across 6+ controllers via inline `hasAnyRole()` checks and route-level `role:` middleware.

**Fix:**
```php
// app/Policies/GivingRecordPolicy.php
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

// In GivingRecordController:
public function approve(Request $request, GivingRecord $record): JsonResponse
{
    $this->authorize('approve', $record);
    // ...
}
```

Policies replace both the route-level `role:` middleware and inline checks. The middleware can be removed once policies are wired (or kept as a fast-fail first layer).

**Effort:** 2–3 hours

---

### 20. Install Larastan for static analysis

**Problem:** No PHPStan/Larastan. Type errors aren't caught before runtime.

**Fix:**
```bash
composer require --dev larastan/larastan
```

**Config** `backend/phpstan.neon`:
```yaml
includes:
    - vendor/larastan/larastan/extension.neon
parameters:
    level: 5
    paths:
        - app/
    checkMissingIterableValueType: false
    reportUnmatchedIgnoredErrors: true
```

Run: `./vendor/bin/phpstan analyse`

**Strategy:** Start at level 1, fix, increment to 5. Add to CI alongside Pint.

**Effort:** 30 min setup / 2–4 hours fixing initial errors

---

### 21. Add `AbortController` to API request layer

**Problem:** No request cancellation. Rapid filter changes cause stale-response race conditions where an old response overwrites a newer one.

**File:** `frontend/src/lib/api.ts` (line 312, `request()` function)

**Fix:**
```ts
// Add an optional signal parameter to request():
async function request<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, opts)
  if (!response.ok) { /* ... existing error handling ... */ }
  return response.json()
}

// In list-fetch functions, accept an AbortSignal:
export async function fetchMembers(token: string, params?: URLSearchParams, signal?: AbortSignal): Promise<Member[]> {
  const qs = params ? `?${params}` : ''
  return request<Member[]>(`/api/members${qs}`, { headers: headers(token), signal })
}

// In the page component:
const abortRef = useRef<AbortController>()

const load = useCallback(async () => {
  abortRef.current?.abort()
  const ac = new AbortController()
  abortRef.current = ac
  try {
    const data = await fetchMembers(token, params, ac.signal)
    setMembers(data)
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return
    setError(err instanceof Error ? err.message : 'Failed to load')
  }
}, [token, params])
```

**Effort:** 1–2 hours

---

### 22. Add soft deletes to financial tables

**Problem:** Financial records (giving_records, fund_transactions, expenses) are hard-deleted with no audit trail.

**Fix:**
```php
// Migration: 2024_01_01_000200_add_soft_deletes_to_financial_tables.php
public function up(): void
{
    Schema::table('giving_records', fn (Blueprint $t) => $t->softDeletes());
    Schema::table('fund_transactions', fn (Blueprint $t) => $t->softDeletes());
    Schema::table('expenses', fn (Blueprint $t) => $t->softDeletes());
}
```

**In models:**
```php
class GivingRecord extends Model
{
    use SoftDeletes;
    // ...
}
```

**Note:** `FundController::summary()` and `BudgetController::summary()` will need `withTrashed()` on their aggregate queries if deleted records should still count toward totals. Decide per business rule — likely yes for financial audit purposes.

**Effort:** 30 min

---

### 23. Narrow CORS to specific Vercel project URL

**Problem:** `config/cors.php` has `'allowed_origins_patterns' => ['https://.*\.vercel.app']` which matches any Vercel deployment, not just this project's.

**File:** `backend/config/cors.php`

**Fix:**
```php
// Before:
'allowed_origins_patterns' => [
    'https://.*\.vercel\.app',
],

// After — match only this project's Vercel deployments:
'allowed_origins_patterns' => array_filter([
    // Exact production URL
    env('FRONTEND_URL'),
    // Optional: preview deployments for this project only
    // Replace 'church-portal' with your actual Vercel project name
    env('VERCEL_PREVIEW_PATTERN'), // e.g. 'https://church-portal-.*\.vercel\.app'
]),
```

**`backend/.env.example`:**
```
# For production: set to your exact Vercel URL
FRONTEND_URL=https://church-portal.vercel.app
# Optional: allow your project's preview deployments
VERCEL_PREVIEW_PATTERN=https://church-portal-.*\.vercel\.app
```

If preview deployments aren't needed, remove the pattern entirely and rely only on the exact `FRONTEND_URL`.

**Effort:** 5 min

---

## Summary

| Tier | Items | Est. Effort | Impact |
|---|---|---|---|
| **Immediate** | 1–7 | ~1 hour | Closes all critical security/data-safety holes |
| **Short-term** | 8–16 | ~10–14 hours | TypeScript safety, performance, CI, error handling |
| **Medium-term** | 17–23 | ~12–20 hours | Test coverage, code quality, static analysis, audit trail |

Each item is independently shippable. The tiers represent priority, not dependencies — items within a tier can be done in any order.
