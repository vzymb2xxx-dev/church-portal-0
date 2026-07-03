# Requirements Document

## Introduction

This spec covers the remediation of 23 audit findings across the Church Portal project. The findings are organized into three tiers by urgency: Tier 1 addresses immediate security and data-safety issues (items 1–7), Tier 2 addresses engineering quality improvements (items 8–16), and Tier 3 addresses medium-term depth improvements covering test coverage, code quality, static analysis, and audit trails (items 17–23). All 23 items are in scope.

## Glossary

- **Repository**: The church-portal git repository tracked by version control.
- **Git Index**: The git staging area that determines which files are tracked in commits.
- **GitignoreFile**: The `.gitignore` file at the repository root that excludes files from git tracking.
- **ngrok.yml**: The ngrok tunnel configuration file at the repository root containing the ngrok authtoken.
- **pastor-files/**: The directory at the repository root containing sensitive church documents and member photos.
- **NotificationController**: The Laravel controller at `backend/app/Http/Controllers/NotificationController.php`.
- **AuthController**: The Laravel controller responsible for login/logout.
- **SecurityHeadersMiddleware**: The Laravel middleware class at `backend/app/Http/Middleware/SecurityHeaders.php`.
- **Dockerfile**: The development container definition at `backend/Dockerfile`.
- **DockerCompose**: The `docker-compose.yml` file at the repository root.
- **TsConfig**: The TypeScript compiler configuration at `frontend/tsconfig.app.json`.
- **AppTsx**: The React application entry file at `frontend/src/App.tsx`.
- **ApiTs**: The typed fetch wrapper module at `frontend/src/lib/api.ts`.
- **Sanctum**: Laravel Sanctum, the API token authentication package used by the backend.
- **SanctumConfig**: The Sanctum configuration file at `backend/config/sanctum.php`.
- **ErrorBoundary**: A React class component that catches render-time errors and displays a fallback UI.
- **CorsConfig**: The CORS configuration file at `backend/config/cors.php`.
- **CI**: Continuous Integration — automated checks run on each push and pull request via GitHub Actions.
- **FormRequest**: A Laravel class in `app/Http/Requests/` that encapsulates validation rules for a controller action.
- **Policy**: A Laravel authorization class in `app/Policies/` that centralizes permission checks for a model.
- **Larastan**: The PHPStan static analysis extension for Laravel.
- **AbortController**: The Web API class used to cancel in-flight fetch requests.
- **SoftDeletes**: The Laravel trait that marks records as deleted without removing them from the database.
- **IndexMigration**: A Laravel migration that adds database indexes to frequently-queried columns.
- **PHPUnit**: The PHP testing framework used by the backend, configured in `phpunit.xml`.

---

## Requirements

### Requirement 1 — Remove ngrok authtoken from git tracking

**User Story:** As a repository maintainer, I want the ngrok authtoken removed from git tracking and blocked from future commits, so that live credentials are not exposed to anyone with repository access.

#### Acceptance Criteria

1. WHEN `git rm --cached ngrok.yml` is executed, THE Repository SHALL remove `ngrok.yml` from the Git Index without deleting the local file.
2. THE GitignoreFile SHALL contain an entry that matches `ngrok.yml`, preventing future commits of that file.
3. WHEN `git status` is checked after the operation, THE Repository SHALL report `ngrok.yml` as untracked, not staged.

---

### Requirement 2 — Remove pastor-files/ from git tracking

**User Story:** As a repository maintainer, I want sensitive church documents and member photos untracked from the repository, so that private member data is not stored in version control.

#### Acceptance Criteria

1. WHEN `git rm -r --cached pastor-files/` is executed, THE Repository SHALL remove all 19 files in `pastor-files/` from the Git Index without deleting the local directory.
2. THE GitignoreFile SHALL contain an entry that matches `pastor-files/`, preventing future commits of that directory.
3. WHEN `git status` is checked after the operation, THE Repository SHALL report `pastor-files/` as untracked.

---

### Requirement 3 — Fix notification IDOR with ownership check

**User Story:** As a security engineer, I want notification endpoints to verify ownership before acting on a record, so that authenticated users cannot read or delete another user's notifications by guessing an ID.

#### Acceptance Criteria

1. WHEN `PATCH /api/notifications/{id}/read` is called, THE NotificationController SHALL resolve the notification by querying only the authenticated user's notifications using `$request->user()->notifications()->findOrFail($id)`.
2. IF the requested notification ID does not belong to the authenticated user, THEN THE NotificationController SHALL return an HTTP 404 response.
3. WHEN `DELETE /api/notifications/{id}` is called, THE NotificationController SHALL resolve the notification by querying only the authenticated user's notifications using `$request->user()->notifications()->findOrFail($id)`.
4. IF the requested notification ID does not belong to the authenticated user, THEN THE NotificationController SHALL return an HTTP 404 response.
5. THE `backend/routes/api.php` SHALL define the notification routes using `{id}` path parameters, not route-model binding, to prevent framework-level resolution that bypasses ownership checks.

---

### Requirement 4 — Add rate limiting to the login endpoint

**User Story:** As a security engineer, I want the login endpoint to enforce rate limiting, so that brute-force credential attacks are mitigated.

#### Acceptance Criteria

1. THE `backend/routes/api.php` SHALL attach a rate-limiting middleware to the `POST /api/login` route that allows a maximum of 5 requests per minute per IP address.
2. IF a client exceeds 5 login attempts within one minute, THEN THE AuthController SHALL return an HTTP 429 response.
3. WHERE a named rate limiter is configured in `AppServiceProvider`, THE rate limiter SHALL key on both the client IP address and the submitted email value, so that distributed attacks against a single account are also throttled.

---

### Requirement 5 — Add security headers middleware

**User Story:** As a security engineer, I want all API responses to include standard security headers, so that clients are protected against common web attacks even when the backend is accessed directly.

#### Acceptance Criteria

1. THE SecurityHeadersMiddleware SHALL set the `X-Content-Type-Options` response header to `nosniff` on every response.
2. THE SecurityHeadersMiddleware SHALL set the `X-Frame-Options` response header to `DENY` on every response.
3. THE SecurityHeadersMiddleware SHALL set the `Referrer-Policy` response header to `strict-origin-when-cross-origin` on every response.
4. THE SecurityHeadersMiddleware SHALL set the `Permissions-Policy` response header to `geolocation=(), microphone=(), camera=()` on every response.
5. WHEN the incoming request is over HTTPS, THE SecurityHeadersMiddleware SHALL set the `Strict-Transport-Security` header to `max-age=31536000; includeSubDomains; preload`.
6. THE `backend/bootstrap/app.php` SHALL register SecurityHeadersMiddleware as a global middleware so that it applies to all API responses.

---

### Requirement 6 — Run backend container as non-root user

**User Story:** As a security engineer, I want the backend Docker container to run as a non-root user, so that a container escape does not grant host root privileges.

#### Acceptance Criteria

1. THE Dockerfile SHALL create a non-root system group named `app` and a non-root system user named `app` prior to the `ENTRYPOINT` instruction.
2. THE Dockerfile SHALL set ownership of `/var/www/html` and its required subdirectories (`storage/framework/sessions`, `storage/framework/views`, `storage/framework/cache`, `storage/logs`, `bootstrap/cache`) to the `app` user.
3. THE Dockerfile SHALL include a `USER app` directive so that the container process runs as the `app` user.

---

### Requirement 7 — Remove hardcoded APP_DEBUG from docker-compose.yml

**User Story:** As a developer, I want APP_DEBUG to be controlled by the local environment rather than hardcoded in docker-compose.yml, so that production deployments do not accidentally expose stack traces.

#### Acceptance Criteria

1. THE DockerCompose SHALL define the `APP_DEBUG` environment variable for the backend service using the interpolation syntax `${APP_DEBUG:-false}`, defaulting to `false` when the variable is not set in the host environment.
2. WHEN a developer sets `APP_DEBUG=true` in their local `.env` file, THE DockerCompose SHALL pass that value into the container, enabling debug output for local development.

---

### Requirement 8 — Enable TypeScript strict mode and fix all resulting errors

**User Story:** As a frontend engineer, I want TypeScript strict mode enabled and all resulting errors fixed in one pass, so that null safety, implicit-any, and other type-safety checks are enforced across the entire frontend codebase.

#### Acceptance Criteria

1. THE TsConfig SHALL include `"strict": true` in the `compilerOptions` object alongside the existing `noUnusedLocals`, `noUnusedParameters`, and `noFallthroughCasesInSwitch` flags.
2. WHEN `npx tsc --noEmit` is executed against the frontend source, THE TypeScript compiler SHALL report zero errors.
3. THE frontend source SHALL resolve all nullable field accesses identified by strict mode using optional chaining (`?.`), nullish coalescing (`??`), or explicit type guards — no `as any` casts to suppress errors.

---

### Requirement 9 — Add React.lazy + Suspense for route-level code splitting

**User Story:** As a frontend engineer, I want each page loaded lazily, so that the initial bundle size is reduced and users experience faster first-load times.

#### Acceptance Criteria

1. THE AppTsx SHALL import all 22 page components using `React.lazy()` instead of static `import` statements.
2. WHEN a named export is lazy-loaded, THE AppTsx SHALL use the `.then(m => ({ default: m.ComponentName }))` wrapper to satisfy the `React.lazy` default-export requirement.
3. EACH lazy-loaded route in AppTsx SHALL be wrapped in a `<Suspense>` boundary with a visible skeleton fallback so that the page does not render a blank area during loading.
4. WHEN `npm run build` is executed, THE Vite bundler SHALL produce separate chunk files for each lazy-loaded page.

---

### Requirement 10 — Add server-side pagination to all index endpoints

**User Story:** As a backend engineer, I want every list endpoint to return paginated results, so that the API does not load all database records into memory on each request as the dataset grows.

#### Acceptance Criteria

1. EACH controller `index()` method that currently calls `->get()` to return all records SHALL be updated to call `->paginate($perPage)` instead.
2. THE paginated response SHALL include a `data` array and a `meta` object containing `current_page`, `last_page`, and `total` fields.
3. THE `per_page` value SHALL be derived from the `per_page` query parameter, defaulting to 50, and capped at a maximum of 200.
4. WHEN the `meta` field is present in the API response, THE frontend list components SHALL continue to function correctly, reading the member or record data from the `data` key.

---

### Requirement 11 — Fix N+1 queries with eager loading

**User Story:** As a backend engineer, I want related models loaded in batch rather than per-iteration, so that list endpoints do not execute N+1 queries as the number of records grows.

#### Acceptance Criteria

1. THE `MemberController::index()` method SHALL eager-load the `group`, `household`, `leader`, and latest `growthLogs` relationships using `->with()` before calling `->get()` or `->paginate()`, eliminating per-member relationship queries.
2. THE `MemberController` SHALL retrieve event attendance for all members on a page in a single query keyed by `member_id`, rather than calling a per-member attendance method inside a `map()` loop.
3. THE `GroupController::index()` method SHALL aggregate attendance data for all groups in one database query grouped by `group_id`, rather than executing a separate query per group inside `groupPayload()`.
4. THE `FundController::index()` method SHALL compute contribution and withdrawal totals for all funds in two aggregate queries (one per transaction type), rather than executing two queries per fund inside `summary()`.
5. THE `BudgetController::index()` method SHALL compute expense totals for all budgets in one aggregate query, rather than executing a separate query per budget inside `summary()`.

---

### Requirement 12 — Add database indexes on filtered columns

**User Story:** As a backend engineer, I want indexes on all frequently-filtered foreign key and status columns, so that list queries with WHERE clauses do not perform full table scans as data grows.

#### Acceptance Criteria

1. THE IndexMigration SHALL add indexes on the `members` table for the `group_id`, `leader_id`, `household_id`, `status`, and `growth_stage` columns.
2. THE IndexMigration SHALL add indexes on the `giving_records` table for the `member_id`, `event_id`, `fund_id`, `group_id`, `status`, and `given_at` columns.
3. THE IndexMigration SHALL add indexes on the `notifications` table for the `user_id` and `read_at` columns.
4. THE IndexMigration SHALL add indexes on the `prayer_requests` table for the `status`, `category`, and `priority` columns.
5. THE IndexMigration SHALL add indexes on the `service_assignments` table for the `event_id`, `ministry_id`, `member_id`, and `status` columns.
6. THE IndexMigration SHALL add an index on the `growth_logs` table for the `member_id` column.
7. WHEN `php artisan migrate` is executed, THE IndexMigration SHALL apply without errors on both SQLite (test) and MySQL (production) databases.

---

### Requirement 13 — Set Sanctum token expiration

**User Story:** As a security engineer, I want API tokens to have a configurable expiration, so that long-lived tokens from inactive sessions cannot be used indefinitely.

#### Acceptance Criteria

1. THE SanctumConfig SHALL set the `expiration` value using `env('SANCTUM_EXPIRATION', null)`, so that the expiry duration is controlled by an environment variable rather than hardcoded.
2. THE `backend/.env.example` SHALL include a `SANCTUM_EXPIRATION` key with a comment indicating the recommended production value of `2592000` (30 days in minutes).
3. WHEN `SANCTUM_EXPIRATION` is set to a positive integer in the environment, THE Sanctum package SHALL automatically refuse requests authenticated with tokens older than the configured number of minutes.

---

### Requirement 14 — Add ErrorBoundary component

**User Story:** As a frontend engineer, I want render errors to be caught and displayed gracefully, so that a bug in one page does not crash the entire application with a white screen.

#### Acceptance Criteria

1. THE ErrorBoundary SHALL be implemented as a React class component in `frontend/src/lib/ErrorBoundary.tsx` using `getDerivedStateFromError` to transition to an error state.
2. WHEN a child component throws a render-time error, THE ErrorBoundary SHALL display an error message and the error text instead of the failed component.
3. THE ErrorBoundary fallback UI SHALL include a reload button that resets the error state and calls `window.location.reload()`.
4. THE AppTsx SHALL wrap each lazy-loaded route with the ErrorBoundary component so that a single page error does not affect the rest of the application.

---

### Requirement 15 — Add catch-all 404 route

**User Story:** As a frontend engineer, I want unknown URLs to render a 404 page, so that users navigating to non-existent routes see a helpful message rather than a blank page.

#### Acceptance Criteria

1. THE AppTsx SHALL include a `<Route path="*">` catch-all route as the last child inside the Shell layout route.
2. WHEN a user navigates to a URL that does not match any defined route, THE React Router SHALL render the 404 route element displaying a "Page not found" message.
3. THE 404 route element SHALL include a navigation link to `/dashboard` so the user can return to a known page.

---

### Requirement 16 — Set up GitHub Actions CI

**User Story:** As a developer, I want lint, type-checking, and tests to run automatically on every push and pull request, so that regressions are caught before they reach the main branch.

#### Acceptance Criteria

1. THE `.github/workflows/ci.yml` file SHALL define a `backend` job that runs on `ubuntu-latest`, installs PHP 8.4 with the Swoole extension, runs `./vendor/bin/pint --test`, and runs `php artisan test` using SQLite in-memory as configured in `phpunit.xml`.
2. THE `.github/workflows/ci.yml` file SHALL define a `frontend` job that runs on `ubuntu-latest`, installs Node 22, runs `npm ci`, runs `npm run lint`, runs `npx tsc --noEmit`, and runs `npm run build`.
3. THE CI workflow SHALL trigger on `push` to the `master` branch and on `pull_request` targeting the `master` branch.
4. WHEN the `backend` or `frontend` job fails, THE CI workflow SHALL mark the check as failed and block the associated pull request from merging.
5. THE `e2e` job SHALL depend on the `backend` and `frontend` jobs completing successfully before it runs Playwright tests.

---

### Requirement 17 — Write backend feature tests

**User Story:** As a backend engineer, I want automated feature tests for authentication and financial logic, so that regressions in critical flows are detected before deployment.

#### Acceptance Criteria

1. THE `tests/Feature/` directory SHALL contain an `AuthTest.php` file with tests covering: successful login returning a token and user payload, rejection of an inactive user with HTTP 403, and rejection of invalid credentials with HTTP 401.
2. THE `tests/Feature/` directory SHALL contain a `GivingRecordTest.php` file with tests covering: creation of a giving record by an authorized role, approval of a pending record, rejection of a pending record, prevention of double-approval on an already-approved record, and rejection of an unauthorized role attempting approval.
3. THE `tests/Feature/` directory SHALL contain tests for the settings endpoints covering: role-gate enforcement on `reset-church` and `load-demo-data`, so that non-admin roles receive HTTP 403.
4. WHEN `php artisan test` is executed, THE PHPUnit test suite SHALL run all new feature tests using the SQLite in-memory database configured in `phpunit.xml`, with no MySQL service container required.

---

### Requirement 18 — Add Form Requests to eliminate validation duplication

**User Story:** As a backend engineer, I want each controller's validation rules defined once in a dedicated Form Request class, so that `store()` and `update()` methods do not duplicate rule arrays.

#### Acceptance Criteria

1. THE `app/Http/Requests/` directory SHALL contain one `FormRequest` subclass per resource controller that currently duplicates validation logic between `store()` and `update()`.
2. EACH FormRequest SHALL define a `rules()` method returning the canonical validation rule array for that resource.
3. THE controller `store()` and `update()` methods SHALL accept the corresponding FormRequest as their first parameter and call `$request->validated()` to retrieve sanitized input, removing inline `$request->validate()` calls.
4. WHEN a `PATCH` request omits a field, THE FormRequest SHALL only validate fields that are present in the request payload, preventing unnecessary required-field errors on partial updates.

---

### Requirement 19 — Add Laravel Policies for centralized authorization

**User Story:** As a backend engineer, I want authorization rules for each resource defined in Policy classes, so that permission checks are centralized and not scattered across controllers and route middleware.

#### Acceptance Criteria

1. THE `app/Policies/` directory SHALL contain one Policy class per resource that currently uses inline `hasAnyRole()` checks or route-level `role:` middleware for authorization.
2. EACH Policy class SHALL define authorization methods (such as `viewAny`, `create`, `update`, `delete`, `approve`) that call the user's role-check methods and return a boolean.
3. THE controller action methods SHALL call `$this->authorize(action, model)` using the registered Policy, replacing both inline role checks and the redundant route-level `role:` middleware where the Policy covers the same gate.
4. WHEN an authenticated user without the required role calls an authorized endpoint, THE Policy SHALL cause Laravel to return an HTTP 403 response.

---

### Requirement 20 — Install Larastan for static analysis

**User Story:** As a backend engineer, I want PHPStan static analysis integrated into the backend, so that type errors and undefined-variable bugs are caught before runtime.

#### Acceptance Criteria

1. THE `backend/composer.json` SHALL list `larastan/larastan` as a `require-dev` dependency.
2. THE `backend/phpstan.neon` configuration file SHALL include the Larastan extension, set `paths` to `app/`, and configure `level` to at least 5.
3. WHEN `./vendor/bin/phpstan analyse` is executed, THE Larastan tool SHALL report zero errors at the configured level against the application source code.
4. THE `.github/workflows/ci.yml` `backend` job SHALL include a step that runs `./vendor/bin/phpstan analyse` so that static analysis failures block the CI check.

---

### Requirement 21 — Add AbortController to API request layer

**User Story:** As a frontend engineer, I want in-flight API requests to be cancelled when a new request supersedes them, so that rapid filter changes do not cause stale responses to overwrite newer results.

#### Acceptance Criteria

1. THE ApiTs `request()` function SHALL accept an optional `signal` parameter of type `AbortSignal` and forward it to the underlying `fetch()` call.
2. THE list-fetch functions in ApiTs (such as `fetchMembers`) SHALL accept an optional `signal` parameter and pass it through to `request()`.
3. WHEN a list-fetch is initiated in a page component, THE component SHALL cancel any in-flight request from the previous call using an `AbortController` ref before issuing the new request.
4. IF a fetch is aborted, THEN THE page component SHALL silently discard the `AbortError` without setting an error state or displaying an error message to the user.

---

### Requirement 22 — Add soft deletes to financial tables

**User Story:** As a finance administrator, I want deleted financial records to be soft-deleted rather than permanently removed, so that an audit trail is preserved for compliance purposes.

#### Acceptance Criteria

1. A new Laravel migration SHALL add a `deleted_at` nullable timestamp column to the `giving_records`, `fund_transactions`, and `expenses` tables.
2. THE `GivingRecord`, `FundTransaction`, and `Expense` Eloquent models SHALL use the `SoftDeletes` trait so that `delete()` calls set `deleted_at` instead of removing the row.
3. WHEN a financial record is deleted through the API, THE record SHALL remain in the database with a non-null `deleted_at` value and SHALL be excluded from standard query results.
4. THE `FundController::summary()` and `BudgetController::summary()` aggregate queries SHALL include soft-deleted records in their totals using `withTrashed()`, so that historical financial summaries remain accurate after a record is soft-deleted.

---

### Requirement 23 — Narrow CORS allowed origins

**User Story:** As a security engineer, I want CORS allowed origins restricted to this project's own domains, so that any Vercel project cannot make credentialed API requests by default.

#### Acceptance Criteria

1. THE CorsConfig `allowed_origins_patterns` array SHALL not contain the wildcard pattern `https://.*\.vercel\.app`.
2. THE CorsConfig SHALL read the allowed origin from the `FRONTEND_URL` environment variable for the exact production URL.
3. WHERE preview deployments are required, THE CorsConfig SHALL read an optional project-scoped pattern from the `VERCEL_PREVIEW_PATTERN` environment variable, matching only URLs beginning with the specific project name (e.g., `https://church-portal-.*\.vercel\.app`).
4. THE `backend/.env.example` SHALL include `FRONTEND_URL` and `VERCEL_PREVIEW_PATTERN` keys with comments explaining their purpose.
5. WHEN `VERCEL_PREVIEW_PATTERN` is not set, THE CorsConfig SHALL allow only the origin specified by `FRONTEND_URL`, with no wildcard Vercel pattern active.
