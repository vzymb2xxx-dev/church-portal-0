# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Church Portal is a lightweight church management system tracking members, small groups, and spiritual growth paths. It uses a decoupled architecture: a Laravel API backend and a React SPA frontend communicating over REST.

## Development Commands

### Backend (runs inside Docker)

```powershell
docker compose up -d --build                          # Start MySQL + backend
docker compose exec backend php artisan migrate       # Run migrations
docker compose exec backend php artisan migrate --seed # Migrate + seed demo data
docker compose exec backend php artisan tinker        # REPL
docker compose exec backend php artisan test          # Run all tests
docker compose exec backend php artisan test --filter=ExampleTest  # Single test
docker compose exec backend ./vendor/bin/pint         # Code formatting (Laravel Pint)
```

### Frontend

```powershell
cd frontend
npm install        # Install dependencies
npm run dev        # Dev server at http://localhost:5173
npm run build      # Type-check + production build
npm run lint       # ESLint
```

### Default login: `admin@church.local` / `password`

## Architecture

### Backend (Laravel 13 + Sanctum)

- **API-only** — no Blade views, no frontend assets. All routes in `backend/routes/api.php`.
- **Auth**: Sanctum token-based. Login returns a Bearer token; all other routes are behind `auth:sanctum` middleware.
- **Models**: `Member`, `Group`, `GrowthLog`, `User`. Members belong to a Group; Groups have a coordinator (a Member). GrowthLog tracks stage transitions with audit trail (`changed_by` → User).
- **Controllers**: Thin resource controllers (`MemberController`, `GroupController`, `DashboardController`, `AuthController`). No service layer — logic lives in controllers.
- **Member statuses**: `visitor`, `attendee`, `member`
- **Growth stages**: `new`, `connected`, `growing`, `serving`, `leader_ready`
- Growth stage changes on Member update auto-create a GrowthLog entry.

### Frontend (React 19 + TypeScript + Vite + Tailwind v4)

- **Routing**: React Router v7. `App.tsx` handles auth state and renders either `LoginPage` or the `Shell` layout (top nav + `<Outlet />`).
- **Auth token** is passed to child routes via `useOutletContext({ token })` — pages call API functions from `lib/api.ts` with this token.
- **API layer**: `frontend/src/lib/api.ts` — typed fetch wrappers for every endpoint. Base URL configurable via `VITE_API_URL` env var (defaults to same-origin; Vite proxies `/api` to `localhost:8000` in dev).
- **UI components**: `frontend/src/lib/ui.tsx` — reusable components (FormModal, ConfirmDialog, ErrorBanner, Skeleton loaders, MemberDetailModal, GrowthHistory timeline, ThemeToggle, toast system).
- **Charts**: `frontend/src/lib/charts.tsx` — Chart.js via react-chartjs-2.
- **Pages**: `Dashboard.tsx`, `MembersPage.tsx`, `GroupsPage.tsx`.

### Theming & Design System

- **Tailwind v4** with `@theme` custom properties in `frontend/src/index.css` — not a `tailwind.config` file. All colors use OKLCH.
- Dark mode via `data-theme="dark"` attribute + `prefers-color-scheme` media query fallback.
- Three-way toggle: light / dark / system.
- Design tokens documented in `DESIGN.md` (palette, typography scale, spacing, component specs).
- Icons: Lucide React, 18px size, strokeWidth 1.5.

### Infrastructure

- Docker Compose runs MySQL 8 and the Laravel backend (PHP 8.4 CLI image with artisan serve).
- Backend source is bind-mounted into the container — edits are live.
- Frontend is **not** in Docker — run `npm run dev` on the host.

## Key Domain Concepts

- A **Member** has a `status` (visitor → attendee → member) and a `growth_stage` (new → connected → growing → serving → leader_ready).
- A **Group** (small group) has a `coordinator` (a Member) and many Members.
- **GrowthLog** entries are append-only audit records of stage transitions.
- The **Dashboard** aggregates member counts by status/stage and shows 12-month growth transition trends.

## Design Principles (from PRODUCT.md)

- People over data — foreground the person, not the record.
- Light by default — start with the minimum that works.
- WCAG 2.1 AA minimum. Church communities include older adults — contrast and readability matter. Support keyboard navigation and screen readers. Respect `prefers-reduced-motion`.
