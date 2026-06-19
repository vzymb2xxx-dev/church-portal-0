---
name: ponytail-audit-hunting
description: Methodology for hunting over-engineering in Laravel+React CRUD projects: cross-reference definitions (model relationships, API functions, deps) against actual usage via grep to confirm dead code before listing findings.
source: auto-skill
extracted_at: '2026-06-19T01:58:17.410Z'
---

## Procedure

### 1. Inventory deps + structure first
- Read `composer.json` and `package.json` (both backend and frontend) for dependency lists.
- Get full directory tree excluding `.git`, `node_modules`, `vendor`.
- Flag any duplicate tooling across backend/frontend (e.g., both running Vite+Tailwind independently).

### 2. Read all source files in parallel
- Batch-read every controller, model, route file, seeder, factory, and test.
- Batch-read every frontend page, lib module, App.tsx, and CSS.
- Goal: have the full source in context before hunting.

### 3. Hunt by category, verify with grep

For each suspected finding, **grep for usage before declaring it dead**:

| Category | How to verify |
|----------|--------------|
| **Unused model relationship** | Grep the relationship name across all controllers, seeders, and frontend code. If zero callers outside the model definition itself → `delete:` |
| **Unused API function** | Grep the function name in `.tsx` files. If only imported but never called, or never imported at all → `delete:` |
| **Unused dependency** | Grep for the package's imports across source files. If the only usage is scaffold defaults (e.g., `Notifiable` on User, `welcome.blade.php` CSS) → `native:` or `delete:` |
| **Duplicate build pipeline** | Compare backend and frontend `package.json` deps. If backend is API-only but has Vite/Tailwind/laravel-vite-plugin → `delete:` the whole backend frontend scaffold |
| **Unused pivot table/migration** | Grep the pivot table name and the relationship that uses it. If zero rows seeded and zero callers → `delete:` |
| **Hand-rolled stdlib** | Check if DOM helpers or utility functions duplicate what the platform API already provides (e.g., `getComputedStyle` vs manual DOM probing) → `stdlib:` |
| **Scaffold leftovers** | `ExampleTest.php`, `welcome.blade.php`, `console.php` with only `inspire` — grep for any real customization. If zero → `delete:` |

### 4. Rank and report
- One line per finding: `<tag> <what to cut>. <replacement>. [path]`
- Biggest potential line savings / dep cuts first.
- End with `net: -<N> lines, -<M> deps possible.` or `Lean already. Ship.`

## Gotchas

- **API-only Laravel + separate SPA**: The backend `package.json` with Vite/Tailwind is the #1 over-engineering pattern. It's Laravel scaffold default, not a conscious choice. The SPA has its own Vite. Kill the backend's.
- **BelongsToMany with zero usage**: Pivot tables for "future many-to-many" are common YAGNI. Verify the HasMany FK path is actually being used before flagging the BelongsToMany.
- **Reverse relationships**: `coordinatedGroups()`, `roster()` — Laravel makes it easy to define both directions. The reverse direction is often never queried. Grep before declaring dead.
- **`fill` key in lookup maps**: When charts migrate from Chart.js to CSS-only bars (BarList), the `fill` property becomes dead. Check which chart components actually consume each key.
- **bootstrap/app.php route registration**: When deleting `routes/web.php` or `routes/console.php`, you must also remove the corresponding `web:` / `commands:` entries from `withRouting()` in `bootstrap/app.php`. Leaving stale file references causes a boot crash.
- **composer.json scripts**: When removing the backend Vite scaffold, also remove `npm install` / `npm run build` from the `setup` script and `npm run dev` / vite color from the `dev` script — otherwise `composer run dev` will fail trying to run a missing npm.
