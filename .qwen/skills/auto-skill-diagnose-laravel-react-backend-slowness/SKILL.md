---
name: diagnose-laravel-react-backend-slowness
description: Diagnose slow backend responses in a Dockerized Laravel + React app by separating stack/runtime overhead from endpoint query patterns like N+1 list payloads.
source: auto-skill
extracted_at: '2026-06-26T08:16:54.460Z'
---

# Diagnose Laravel + React Backend Slowness

Use this when a user reports slow API responses and asks whether the stack is old/slow or if there is a workaround. The reusable move is to avoid blaming Laravel/PHP first: separate **dev runtime overhead** from **endpoint-specific query shape**.

## Procedure

1. **Confirm the stack is not inherently obsolete**
   - Read `backend/composer.json` for PHP and Laravel versions.
   - Read `docker-compose.yml` for DB/runtime image versions.
   - If the project is on modern PHP/Laravel/MySQL, say so; slowness is probably configuration or query behavior, not "old tech."

2. **Inspect dev runtime configuration**
   - In `docker-compose.yml`, check for:
     - `APP_DEBUG: "true"`
     - `php artisan serve`
     - bind mounts like `./backend:/var/www/html`
   - On Windows + Docker, bind-mounted Laravel source can be a major dev-only slowdown because PHP touches many files per request.
   - `artisan serve` is fine for local dev, but not a high-performance production server.

3. **Check whether backend is actually running before timing**
   - Run `docker compose ps` or an equivalent quick health check.
   - If the backend is not running, report that real timing cannot be measured yet and continue with static likely-cause analysis.

4. **Find likely slow endpoints by reading controllers**
   - Start from `backend/routes/api.php` to identify authenticated API endpoints.
   - Read list-heavy controllers first: `MemberController`, `GroupController`, `EventController`, `GivingRecordController`, dashboard/report controllers.
   - Look for `->get()->map(...)` list endpoints that call helper payload builders per row.

5. **Hunt common Laravel N+1 patterns**
   - Per-row relationship queries inside payload helpers, especially:
     - `relationship()->first()`
     - `relationship()->count()`
     - `relationship()->sum()`
     - `relationship()->latest()->take(...)->get()`
   - Per-row aggregate calls in list maps, e.g. `givingRecords()->whereNotNull(...)->count()` inside an events list.
   - Repeated global lookups inside a per-group/per-row payload helper, e.g. recalculating recent event IDs for every group.

6. **Check payload size and pagination**
   - If list endpoints return all records with nested relations and summaries, call out missing pagination before adding caching.
   - Prefer removing heavy per-row summaries from list endpoints, or computing them in bulk with `withCount`, `withSum`, subqueries, or dedicated detail endpoints.

7. **Recommend cheapest workarounds first**
   - Measure the exact slow endpoint once containers are running.
   - For Windows dev speed, move the repo into WSL/Linux filesystem or avoid slow bind mounts where possible.
   - For non-dev deployments, set `APP_DEBUG=false` and run Laravel caches: `config:cache`, `route:cache`, `event:cache`.
   - Fix the hottest endpoint's N+1 queries before changing frameworks or adding infrastructure.
   - Add pagination to growing CRUD lists.

## Response Shape

Keep the answer practical:

- "Probably not old tech" if the stack is modern.
- List the specific file/line causes found.
- Separate **dev-only slowness** from **real application query slowness**.
- Ask for the exact slow page/API only after giving useful likely causes.

## Example Findings

- `docker-compose.yml` uses `APP_DEBUG=true`, `artisan serve`, and a Windows bind mount: likely dev overhead.
- `MemberController@index` returns every member and maps through a payload helper.
- `profilePayload()` does attendance/giving lookups per member: N+1 query risk.
- `EventController@index` calculates `givers_count` per event after fetching the list: N+1 query risk.
- `GroupController` recalculates recent event IDs inside each group payload: repeated query risk.
