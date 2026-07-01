---
name: playwright-e2e-setup
description: Set up Playwright E2E tests for a Laravel+React app running in Docker — covers Windows localhost DNS fix, PHP_CLI_SERVER_WORKERS for concurrent requests, Vite proxy bypass, API-based auth fixture, undo-toast delete handling, and auto-opened modal patterns.
source: auto-skill
extracted_at: '2026-07-01T05:43:11.276Z'
---

# Playwright E2E Test Setup for Laravel + React (Docker)

Use this when adding Playwright E2E tests to a Laravel API + React SPA app where the backend runs in Docker (`php artisan serve`) and the frontend runs via Vite dev server on the host.

## Prerequisites Check

1. **Backend routes**: Read `backend/routes/api.php` to identify all endpoints, auth flow (Sanctum token-based), and role-gated routes.
2. **Frontend pages**: Read `frontend/src/pages/` for page components and their form field IDs, button text, and dialog patterns.
3. **Login credentials**: Check `AGENTS.md` for default login (e.g. `admin@church.local` / `password`).
4. **Token storage**: Grep `frontend/src/lib/api.ts` for the `TOKEN_KEY` constant and `localStorage.setItem` — needed for the auth fixture.
5. **Existing test tooling**: Check if any test runner is already configured (usually none in these projects).

## Critical Infrastructure Fixes (Trial-and-Errow Wins)

### 1. Windows `localhost` DNS Resolution (~6s per request)

On Windows, `localhost` resolves via DNS which adds ~6s per API call. This causes every test to timeout.

**Fix:** Replace `localhost` with `127.0.0.1` everywhere tests touch the API:

- `vite.config.ts` proxy target: `http://127.0.0.1:8000` (not `http://localhost:8000`)
- Auth helper Node `fetch()`: `http://127.0.0.1:8000/api` (not `http://localhost:8000/api`)
- Playwright `webServer.env.VITE_API_URL`: `http://127.0.0.1:8000` (bypasses Vite proxy entirely)

### 2. PHP Built-in Server is Single-Threaded

`php artisan serve` inside Docker processes one request at a time. With multiple Playwright workers, concurrent API calls queue and timeout.

**Fix:** Add `PHP_CLI_SERVER_WORKERS` to `docker-compose.yml`:

```yaml
backend:
  environment:
    PHP_CLI_SERVER_WORKERS: 8
```

Restart the backend after adding: `docker compose restart backend`.

### 3. Bypass Vite Proxy for Browser API Calls

The Vite dev proxy (`/api` → backend) adds latency. Bypass it by setting `VITE_API_URL` in the Playwright config so the browser calls the backend directly.

**CORS:** Verify `backend/config/cors.php` includes the frontend origin (`http://localhost:5173`) in `allowed_origins`.

```ts
// playwright.config.ts
webServer: {
  command: 'npm run dev',
  url: 'http://localhost:5173',
  reuseExistingServer: !process.env.CI,
  timeout: 30_000,
  env: {
    VITE_API_URL: 'http://127.0.0.1:8000',
  },
},
```

### 4. Config: 1 Worker, High Timeouts

The Dockerized PHP backend is slow (~3-6s per API call). Use 1 worker and generous timeouts:

```ts
workers: 1,
timeout: 180_000,
expect: { timeout: 90_000 },
navigationTimeout: 30_000,
```

## Auth Fixture Pattern (API-based, not UI login)

Instead of logging in via the UI for every test, fetch a token via Node `fetch` and inject it into `localStorage` via `page.addInitScript`. This skips the login form for all authenticated tests.

```ts
// e2e/auth.ts
import { test as base, expect, type Page } from '@playwright/test'

const API_URL = 'http://127.0.0.1:8000/api'  // NOT localhost — see Windows DNS fix
const CREDENTIALS = { email: 'admin@church.local', password: 'password' }

let cachedToken: string | null = null

async function getToken(): Promise<string> {
  if (cachedToken) return cachedToken
  const res = await fetch(`${API_URL}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(CREDENTIALS),
  })
  if (!res.ok) throw new Error(`Auth failed: ${res.status} — is the Docker backend running?`)
  cachedToken = (await res.json()).token
  return cachedToken
}

export const test = base.extend<{ page: Page }>({
  page: async ({ page }, use) => {
    const token = await getToken()
    await page.addInitScript((t) => {
      localStorage.setItem('church_portal_token', t)  // use the app's TOKEN_KEY
    }, token)
    await use(page)
  },
})

export { expect }
```

Tests that need to test the login flow itself use `import { test, expect } from '@playwright/test'` (base Playwright, no auth fixture).

## Test Patterns for CRUD Operations

### Wait for API Response, Not Dialog Close

After clicking submit on a form, wait for the POST/PUT API response before asserting the dialog closed. The dialog closes asynchronously after the API call returns:

```ts
await page.click('button[type="submit"]')
await page.waitForResponse(resp =>
  resp.url().includes('/api/members') && resp.request().method() === 'POST' && resp.ok(),
)
await expect(page.getByRole('dialog')).toHaveCount(0)
```

### Undo-Toast Delete Pattern

This app uses an undo-toast: clicking Delete shows a confirm dialog, then an undo toast that auto-expires after 5s, at which point the actual DELETE API call fires.

**Do NOT try to click the "Dismiss" button** — multiple toasts from previous operations cause strict mode violations (`getByRole('button', { name: 'Dismiss' })` resolves to N elements).

**Correct pattern:** Click confirm, then wait for the DELETE API response (auto-fires after 5s undo timeout), then reload to verify:

```ts
await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
await page.waitForResponse(resp =>
  resp.url().includes('/api/members/') && resp.request().method() === 'DELETE' && resp.ok(),
)
await page.reload()
await expect(page.locator('tbody tr').filter({ hasText: name })).toHaveCount(0)
```

### Auto-Opened Modal After Create

Some pages (e.g. Events) auto-open a detail modal after creating a record. This extra dialog blocks subsequent interactions. Close it before proceeding:

```ts
await page.waitForResponse(resp =>
  resp.url().includes('/api/events') && resp.request().method() === 'POST' && resp.ok(),
)
// Close auto-opened detail modal — use .first() because there may be 2 "Close" buttons
await page.getByRole('dialog').getByRole('button', { name: 'Close' }).first().click()
await expect(page.getByRole('dialog')).toHaveCount(0)
```

Check for this pattern by grepping the page component for `setDetailId(created.id)` or similar auto-open logic after create.

### Search with Debounce

Search inputs typically debounce (300ms). Fill the search, then wait for the filtered result:

```ts
await page.fill('#members-search', name)
await expect(page.locator('tbody tr').filter({ hasText: name })).toBeVisible()
```

For "no results" assertions, search for a non-existent name and check for the empty-state text:

```ts
await page.fill('#members-search', 'ZZZZNONEXISTENT12345')
await expect(page.getByText(/No members match/)).toBeVisible()
```

## File Structure

```
frontend/
  playwright.config.ts
  e2e/
    auth.ts              # auth fixture (API token → localStorage)
    login.spec.ts        # login flow tests (uses base @playwright/test)
    dashboard.spec.ts    # authenticated tests (uses ./auth)
    members.spec.ts     # CRUD: create, search, edit, delete
    groups.spec.ts      # CRUD: create, edit, delete
    events.spec.ts      # CRUD: create, edit, delete (+ auto-modal handling)
```

## package.json Scripts

```json
"test:e2e": "playwright test",
"test:e2e:ui": "playwright test --ui"
```

## Debugging Failed Tests

1. Read `test-results/<test-name>/error-context.md` — contains the page snapshot (accessibility tree) at failure time, showing exactly what was on screen.
2. Screenshots are in `test-results/<test-name>/test-failed-1.png`.
3. Use `--reporter=list` for console output, or `--ui` for interactive debugging.
4. Run a single test file: `npx playwright test e2e/events.spec.ts`
5. Run a single test by name: `npx playwright test -g "create an event"`
