# Implementation Plan: Audit Remediation

## Overview

Remediate all 23 audit findings across the Church Portal project in tier order: Tier 1 closes immediate security and data-safety holes, Tier 2 improves engineering quality, and Tier 3 adds test coverage, static analysis, and audit trails. Each item is independently shippable. All fixes are contained to the existing stack (Laravel 13 / PHP 8.4 backend, React 19 / TypeScript frontend, Docker infrastructure, GitHub Actions CI).

---

## Tasks

### Tier 1 — Immediate Security & Data Safety

- [x] 1. Untrack sensitive files from git and update .gitignore
  - [x] 1.1 Remove `ngrok.yml` from git tracking
    - Run `git rm --cached ngrok.yml` to stage the removal without deleting the local file
    - Add `ngrok.yml` entry to `.gitignore`
    - Verify `git status` reports `ngrok.yml` as untracked
    - _Requirements: 1.1, 1.2, 1.3_

  - [x] 1.2 Remove `pastor-files/` from git tracking
    - Run `git rm -r --cached pastor-files/` to stage removal of all 19 files
    - Add `pastor-files/` entry to `.gitignore`
    - Verify `git status` reports `pastor-files/` as untracked
    - _Requirements: 2.1, 2.2, 2.3_

- [x] 2. Fix Notification IDOR with ownership check
  - [x] 2.1 Replace route-model binding with user-scoped queries in `NotificationController`
    - In `backend/app/Http/Controllers/NotificationController.php`, update `markAsRead(Request $request, $id)` to use `$request->user()->notifications()->findOrFail($id)`
    - Update `destroy(Request $request, $id)` to use `$request->user()->notifications()->findOrFail($id)->delete()`
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

  - [x] 2.2 Update notification routes to use plain `{id}` parameters
    - In `backend/routes/api.php`, change `{notification}` to `{id}` on both `PATCH /notifications/{id}/read` and `DELETE /notifications/{id}` routes
    - _Requirements: 3.5_

  - [x] 2.3 Write property test for notification ownership isolation
    - **Property 1: Notification Ownership Isolation**
    - For any authenticated user A and notification belonging to user B (A ≠ B), any read or delete attempt SHALL return HTTP 404
    - **Validates: Requirements 3.1, 3.2, 3.3, 3.4**

- [x] 3. Add rate limiting to the login endpoint
  - [x] 3.1 Register a named `login` rate limiter in `AppServiceProvider`
    - In `backend/app/Providers/AppServiceProvider.php`, add `RateLimiter::for('login', ...)` in `boot()`, keyed on `ip . '|' . email`, limit 5 per minute
    - _Requirements: 4.1, 4.3_

  - [x] 3.2 Attach rate-limiting middleware to the login route
    - In `backend/routes/api.php`, attach `->middleware('throttle:login')` to `Route::post('/login', ...)`
    - _Requirements: 4.1, 4.2_

- [x] 4. Add security headers middleware
  - [x] 4.1 Create `SecurityHeaders` middleware class
    - Create `backend/app/Http/Middleware/SecurityHeaders.php`
    - Set `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: geolocation=(), microphone=(), camera=()`
    - Conditionally set `Strict-Transport-Security` header only when `$request->isSecure()` is true
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

  - [x] 4.2 Register `SecurityHeaders` as a global middleware
    - In `backend/bootstrap/app.php`, append `SecurityHeaders::class` via `withMiddleware → append()`
    - _Requirements: 5.6_

  - [x] 4.3 Write property test for security headers universality
    - **Property 2: Security Headers Universality**
    - For any API request (authenticated or not, success or error), the response SHALL contain all four mandatory security headers with their specified values
    - **Validates: Requirements 5.1, 5.2, 5.3, 5.4**

- [x] 5. Run backend container as non-root user
  - [x] 5.1 Add non-root user to `backend/Dockerfile`
    - Add `groupadd -r app && useradd -r -g app` RUN instruction
    - Create required storage subdirectories (`storage/framework/{sessions,views,cache}`, `storage/logs`, `bootstrap/cache`)
    - Add `chown -R app:app /var/www/html`
    - Add `USER app` directive before `ENTRYPOINT`
    - _Requirements: 6.1, 6.2, 6.3_

- [x] 6. Remove hardcoded APP_DEBUG from docker-compose.yml
  - [x] 6.1 Replace hardcoded `APP_DEBUG: "true"` with env interpolation
    - In `docker-compose.yml`, change to `APP_DEBUG: ${APP_DEBUG:-false}`
    - _Requirements: 7.1, 7.2_

- [~] 7. Checkpoint — Tier 1 complete
  - Ensure all Tier 1 changes apply cleanly (`docker compose up --build`, `php artisan migrate`, `npm run build`). Ask the user if questions arise.

---

### Tier 2 — Engineering Quality

- [ ] 8. Enable TypeScript strict mode and fix all resulting errors
  - [x] 8.1 Enable strict flags in `frontend/tsconfig.app.json`
    - Add `"strict": true`, `"noUnusedLocals": true`, `"noUnusedParameters": true`, `"noFallthroughCasesInSwitch": true` to `compilerOptions`
    - _Requirements: 8.1_

  - [~] 8.2 Fix all TypeScript errors in frontend source files
    - Run `npx tsc --noEmit` and resolve every error
    - Replace `string | null` from `localStorage.getItem()` using `?? ''` or explicit null checks
    - Replace `as any` event handler params with `React.ChangeEvent<HTMLInputElement>` etc.
    - Fix nullable API response fields with `?.` or `| null` type annotations
    - Fix `useRef<T>(null)` accesses with `.current!` guards or narrowing
    - No `as any` suppressions permitted
    - _Requirements: 8.2, 8.3_

- [ ] 9. Add React.lazy + Suspense for route-level code splitting
  - [x] 9.1 Create `ErrorBoundary` component
    - Create `frontend/src/lib/ErrorBoundary.tsx` as a React class component
    - Implement `getDerivedStateFromError` to capture error state
    - Render fallback UI with error message and a reload button that calls `window.location.reload()`
    - _Requirements: 14.1, 14.2, 14.3_

  - [x] 9.2 Replace all static page imports with `React.lazy` in `App.tsx`
    - In `frontend/src/App.tsx`, replace all 22 static `import` statements with `React.lazy(() => import('./pages/X').then(m => ({ default: m.X })))` pattern
    - Wrap every lazy route in `<Suspense fallback={<Skeleton className="h-96 w-full" />}>`
    - Nest `<ErrorBoundary>` inside each `<Suspense>` boundary
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 14.4_

  - [x] 9.3 Add catch-all 404 route
    - In `frontend/src/App.tsx`, add `<Route path="*">` as the last child inside the Shell layout route
    - Render a "Page not found" message with a `<NavLink to="/dashboard">` link
    - _Requirements: 15.1, 15.2, 15.3_

  - [ ] 9.4 Write property test for catch-all route coverage
    - **Property 5: Catch-All Route Coverage**
    - For any URL path not matching a defined route, React Router SHALL render the 404 element with "Page not found" and a dashboard link
    - **Validates: Requirements 15.1, 15.2, 15.3**

- [ ] 10. Add server-side pagination to all index endpoints
  - [x] 10.1 Update all 12 controller `index()` methods to use `->paginate()`
    - Apply pagination pattern to: `MemberController`, `GroupController`, `EventController`, `HouseholdController`, `PrayerRequestController`, `MinistryController`, `GivingRecordController`, `FundController`, `BudgetController`, `ServiceAssignmentController`, `UserController`, `DiscipleshipController`
    - Read `per_page` from request, default 50, cap at 200: `min($request->integer('per_page', 50), 200)`
    - Return `{ data: [...], meta: { current_page, last_page, total } }` shape from each controller
    - _Requirements: 10.1, 10.2, 10.3_

  - [x] 10.2 Update `frontend/src/lib/api.ts` return types for paginated responses
    - Add `PaginatedResponse<T>` interface with `data: T[]` and `meta: { current_page, last_page, total }`
    - Update all list-fetch function return types from `T[]` to `PaginatedResponse<T>`
    - _Requirements: 10.4_

  - [x] 10.3 Update frontend list components to read from `.data`
    - Update all page components that consume list-fetch functions to read members/records from `response.data` instead of the bare array
    - _Requirements: 10.4_

  - [ ] 10.4 Write property test for paginated response shape invariant
    - **Property 3: Paginated Response Shape Invariant**
    - For any index endpoint and any `per_page` value, response SHALL contain `data` array and `meta` object, and `data.length` SHALL never exceed `min(requested_per_page, 200)`
    - **Validates: Requirements 10.1, 10.2, 10.3**

- [x] 11. Fix N+1 queries with eager loading
  - [x] 11.1 Fix N+1 in `MemberController`
    - In `backend/app/Http/Controllers/MemberController.php`, add `->with(['group', 'household', 'leader', 'growthLogs' => fn($q) => $q->latest()->limit(1)])` before `->paginate()`
    - Batch attendance: query `event_member` once with `whereIn('member_id', $memberIds)` and `groupBy('member_id')`, pass result map into `profilePayload()` instead of calling per-member
    - _Requirements: 11.1, 11.2_

  - [x] 11.2 Fix N+1 in `GroupController`
    - In `backend/app/Http/Controllers/GroupController.php`, aggregate attendance for all groups in one query joined to `events`, grouped by `group_id`
    - _Requirements: 11.3_

  - [x] 11.3 Fix N+1 in `FundController`
    - In `backend/app/Http/Controllers/FundController.php`, replace per-fund sum queries with two aggregate queries (`whereIn('fund_id', $fundIds)` for contributions and withdrawals separately)
    - _Requirements: 11.4_

  - [x] 11.4 Fix N+1 in `BudgetController`
    - In `backend/app/Http/Controllers/BudgetController.php`, replace per-budget expense queries with one aggregate query grouped by `budget_id`
    - _Requirements: 11.5_

- [x] 12. Add database indexes on filtered columns
  - [x] 12.1 Create index migration
    - Create `backend/database/migrations/YYYY_MM_DD_000100_add_indexes_for_filtered_columns.php`
    - Add composite index on `members`: `group_id`, `leader_id`, `household_id`, `status`, `growth_stage`
    - Add composite index on `giving_records`: `member_id`, `event_id`, `fund_id`, `group_id`, `status`, `given_at`
    - Add composite index on `notifications`: `user_id`, `read_at`
    - Add composite index on `prayer_requests`: `status`, `category`, `priority`
    - Add composite index on `service_assignments`: `event_id`, `ministry_id`, `member_id`, `status`
    - Add index on `growth_logs`: `member_id`
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7_

- [ ] 13. Set Sanctum token expiration
  - [x] 13.1 Make Sanctum expiration env-driven
    - In `backend/config/sanctum.php`, change `'expiration' => null` to `'expiration' => env('SANCTUM_EXPIRATION', null)`
    - In `backend/.env.example`, add `SANCTUM_EXPIRATION=2592000` with a comment explaining the 30-day recommendation
    - _Requirements: 13.1, 13.2, 13.3_

  - [ ] 13.2 Write property test for token expiration enforcement
    - **Property 4: Token Expiration Enforcement**
    - A token at time T + E + ε SHALL be rejected with HTTP 401; the same token at T + E - ε SHALL be accepted
    - **Validates: Requirements 13.3**

- [x] 14. Set up GitHub Actions CI
  - [x] 14.1 Create `.github/workflows/ci.yml`
    - Define `backend` job: `ubuntu-latest`, PHP 8.4 + Swoole via `shivammathur/setup-php@v2`, `ramsey/composer-install@v3`, run `./vendor/bin/pint --test`, run `php artisan test`
    - Define `frontend` job: `ubuntu-latest`, Node 22 via `actions/setup-node@v4`, `npm ci`, `npm run lint`, `npx tsc --noEmit`, `npm run build`
    - Define `e2e` job with `needs: [backend, frontend]`, Playwright setup and test run
    - Set `on.push.branches: [master]` and `on.pull_request.branches: [master]`
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5_

- [~] 15. Checkpoint — Tier 2 complete
  - Ensure `npx tsc --noEmit` reports zero errors, `npm run build` succeeds, `php artisan test` passes, and `php artisan migrate` applies indexes cleanly. Ask the user if questions arise.

---

### Tier 3 — Depth Improvements

- [ ] 16. Write backend feature tests
  - [~] 16.1 Create `tests/Feature/AuthTest.php`
    - Use `RefreshDatabase` trait and SQLite in-memory connection from `phpunit.xml`
    - Test: successful login returns token + user payload
    - Test: inactive user login attempt returns HTTP 403
    - Test: wrong password login attempt returns HTTP 401
    - _Requirements: 17.1, 17.4_

  - [~] 16.2 Create `tests/Feature/GivingRecordTest.php`
    - Test: authorized role can create a giving record
    - Test: authorized role can approve a pending record
    - Test: authorized role can reject a pending record
    - Test: double-approving an already-approved record returns HTTP 422
    - Test: unauthorized role attempting approval returns HTTP 403
    - _Requirements: 17.2, 17.4_

  - [~] 16.3 Create `tests/Feature/SettingsTest.php`
    - Test: non-admin calling `reset-church` returns HTTP 403
    - Test: non-admin calling `load-demo-data` returns HTTP 403
    - _Requirements: 17.3, 17.4_

- [ ] 17. Add Form Requests to eliminate validation duplication
  - [x] 17.1 Create Form Request classes for all resource controllers
    - Create `backend/app/Http/Requests/` directory
    - Create one `FormRequest` subclass per resource: `MemberRequest`, `GivingRecordRequest`, `FundRequest`, `BudgetRequest`, `HouseholdRequest`, `EventRequest`, `PrayerRequestRequest`, `MinistryRequest`, `ServiceAssignmentRequest`, `UserRequest`
    - Each `authorize()` returns `true`; each `rules()` returns the canonical rule array for that resource
    - _Requirements: 18.1, 18.2_

  - [ ] 17.2 Update controllers to use Form Requests
    - In each affected controller, replace `store(Request $request)` with `store(MemberRequest $request)` (and equivalent for each resource)
    - Replace `$request->validate([...])` calls with `$request->validated()`
    - Remove duplicated inline rule arrays from `update()` methods
    - _Requirements: 18.3, 18.4_

  - [~] 17.3 Write property test for PATCH partial validation soundness
    - **Property 6: PATCH Partial Validation Soundness**
    - For any resource PATCH endpoint, a payload containing only a non-empty valid subset of optional fields SHALL pass FormRequest validation without errors for absent fields
    - **Validates: Requirements 18.4**

- [ ] 18. Add Laravel Policies for centralized authorization
  - [x] 18.1 Create Policy classes for all gated resources
    - Create `backend/app/Policies/GivingRecordPolicy.php` with `viewAny`, `create`, `approve`, `reject`, `delete` methods
    - Create `backend/app/Policies/MemberPolicy.php` with `viewAny`, `create`, `update`, `delete` methods
    - Create `backend/app/Policies/UserPolicy.php` with `viewAny`, `create`, `update`, `delete` methods
    - Create `backend/app/Policies/FundPolicy.php` with `viewAny`, `create`, `update`, `delete` methods
    - Create `backend/app/Policies/BudgetPolicy.php` with `viewAny`, `create`, `update`, `delete` methods
    - Create `backend/app/Policies/SettingsPolicy.php` with `reset`, `loadDemo` methods
    - Each method calls the user's role-check methods and returns a boolean
    - _Requirements: 19.1, 19.2_

  - [-] 18.2 Wire Policies into controllers and clean up redundant middleware
    - In each affected controller action, call `$this->authorize('action', $model)` using the registered Policy
    - Remove redundant route-level `role:` middleware from `backend/routes/api.php` where the Policy now covers the same gate
    - _Requirements: 19.3, 19.4_

  - [~] 18.3 Write property test for role-based authorization universality
    - **Property 7: Role-Based Authorization Universality**
    - For any Policy-protected endpoint and any user whose role is not in the allowed set, response SHALL be HTTP 403 regardless of resource ID, payload, or HTTP method
    - **Validates: Requirements 19.4**

- [ ] 19. Install Larastan for static analysis
  - [x] 19.1 Install Larastan as a dev dependency
    - Run `composer require --dev larastan/larastan` in `backend/`
    - _Requirements: 20.1_

  - [x] 19.2 Create `backend/phpstan.neon` configuration
    - Include `vendor/larastan/larastan/extension.neon`
    - Set `level: 5`, `paths: [app/]`, `checkMissingIterableValueType: false`, `reportUnmatchedIgnoredErrors: true`
    - _Requirements: 20.2_

  - [-] 19.3 Fix all Larastan errors and wire into CI
    - Run `./vendor/bin/phpstan analyse` and resolve all errors at level 5
    - In `.github/workflows/ci.yml`, add `run: ./vendor/bin/phpstan analyse` step to the `backend` job (after Pint, before tests)
    - _Requirements: 20.3, 20.4_

- [ ] 20. Add AbortController to API request layer
  - [x] 20.1 Add `signal` support to `request()` and list-fetch functions in `api.ts`
    - In `frontend/src/lib/api.ts`, confirm `request()` forwards `signal` from its `RequestInit` opts parameter to `fetch()`
    - Add `signal?: AbortSignal` parameter to all list-fetch functions (`fetchMembers`, `fetchGroups`, `fetchGivingRecords`, etc.) and thread it into the `opts` object
    - Update return types where pagination was added in task 10.2
    - _Requirements: 21.1, 21.2_

  - [-] 20.2 Update page components to cancel in-flight requests
    - In each list-fetching page component, add `const abortRef = useRef<AbortController | null>(null)`
    - In the `load`/`useEffect` callback, call `abortRef.current?.abort()`, create a new `AbortController`, assign it, and pass its `signal` to the fetch function
    - Catch `AbortError` (`err instanceof DOMException && err.name === 'AbortError'`) and return silently without setting error state
    - _Requirements: 21.3, 21.4_

- [ ] 21. Add soft deletes to financial tables
  - [x] 21.1 Create soft-delete migration
    - Create `backend/database/migrations/YYYY_MM_DD_000200_add_soft_deletes_to_financial_tables.php`
    - Add `$t->softDeletes()` (nullable `deleted_at` timestamp) to `giving_records`, `fund_transactions`, and `expenses` tables
    - _Requirements: 22.1_

  - [x] 21.2 Add `SoftDeletes` trait to financial models
    - In `backend/app/Models/GivingRecord.php`, add `use SoftDeletes`
    - In `backend/app/Models/FundTransaction.php`, add `use SoftDeletes`
    - In `backend/app/Models/Expense.php`, add `use SoftDeletes`
    - _Requirements: 22.2, 22.3_

  - [-] 21.3 Update summary queries to include soft-deleted records in totals
    - In `backend/app/Http/Controllers/FundController.php` `summary()`, add `->withTrashed()` to contribution and withdrawal aggregate queries
    - In `backend/app/Http/Controllers/BudgetController.php` `summary()`, add `->withTrashed()` to expense aggregate query
    - _Requirements: 22.4_

  - [~] 21.4 Write property test for soft-delete exclusion from standard queries
    - **Property 8: Soft-Delete Exclusion from Standard Queries**
    - Any deleted financial record SHALL have a non-null `deleted_at` and SHALL NOT appear in standard (non-`withTrashed`) query results
    - **Validates: Requirements 22.2, 22.3**

  - [~] 21.5 Write property test for soft-delete inclusion in financial summaries
    - **Property 9: Soft-Delete Inclusion in Financial Summaries**
    - Summary totals from `FundController::summary()` and `BudgetController::summary()` SHALL equal the sum of all records including soft-deleted ones
    - **Validates: Requirements 22.4**

- [ ] 22. Narrow CORS allowed origins
  - [ ] 22.1 Update `backend/config/cors.php` to use env-driven origins
    - Replace the wildcard `https://.*\.vercel\.app` pattern in `allowed_origins_patterns`
    - Set `'allowed_origins' => [env('FRONTEND_URL', 'http://localhost:5173')]`
    - Set `'allowed_origins_patterns' => array_filter([env('VERCEL_PREVIEW_PATTERN')])` so null entries are filtered out when unset
    - _Requirements: 23.1, 23.2, 23.3, 23.5_

  - [~] 22.2 Update `backend/.env.example` with CORS env keys
    - Add `FRONTEND_URL=https://church-portal.vercel.app` with a comment explaining it is required in production
    - Add commented-out `VERCEL_PREVIEW_PATTERN=https://church-portal-[a-z0-9-]+\.vercel\.app` with a comment explaining its purpose
    - _Requirements: 23.4_

- [~] 23. Final checkpoint — all tiers complete
  - Ensure all tests pass (`php artisan test`), `npx tsc --noEmit` reports zero errors, `./vendor/bin/phpstan analyse` reports zero errors, and `npm run build` succeeds. Ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- All 23 audit items are covered; the task numbering follows tier order (Tier 1 = tasks 1–7, Tier 2 = tasks 8–15, Tier 3 = tasks 16–23)
- Property tests validate universal correctness invariants identified in the design document
- Checkpoints at the end of each tier provide natural integration points
- Each item is independently shippable — within a tier, tasks can be done in any order

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "4.1", "5.1", "6.1", "8.1", "12.1", "13.1", "19.1"] },
    { "id": 1, "tasks": ["2.1", "3.1", "4.2", "9.1", "10.1", "11.1", "11.2", "11.3", "11.4", "19.2"] },
    { "id": 2, "tasks": ["2.2", "3.2", "9.2", "10.2", "14.1", "17.1", "18.1", "21.1"] },
    { "id": 3, "tasks": ["2.3", "4.3", "9.3", "10.3", "13.2", "17.2", "18.2", "19.3", "20.1", "21.2"] },
    { "id": 4, "tasks": ["9.4", "10.4", "17.3", "18.3", "20.2", "21.3", "22.1"] },
    { "id": 5, "tasks": ["16.1", "16.2", "16.3", "21.4", "21.5", "22.2"] }
  ]
}
```
