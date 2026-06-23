# Church Portal

A lightweight church management MVP for tracking **people**, **households**, **small groups/cells**, **attendance**, **growth paths**, **events**, and **giving records**. Built as a modern replacement for legacy church CRM workflows with a people-centered, pilot-ready foundation.

## Stack

- **Backend:** Laravel 13 API with Sanctum token auth
- **Frontend:** React + TypeScript + Vite + Tailwind CSS v4
- **Database:** MySQL 8 via Docker

## Quick Start

### 1. Start Backend + Database

From the project root:

```powershell
copy backend\.env.example backend\.env
docker compose up -d --build
```

Generate an app key and run migrations:

```powershell
docker compose exec backend php artisan key:generate
docker compose exec backend php artisan migrate --seed
```

The API is available at **http://localhost:8000**.

### 2. Start Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

## Demo Credentials

All seeded users use the password `password`.

| Role | Email | Access |
| --- | --- | --- |
| Super Admin | `admin@church.local` | Full setup, reset, settings, ministry, and finance access |
| Head Pastor | `pastor@church.local` | Ministry oversight, reports, members, groups, events, and giving visibility |
| Finance Staff | `finance@church.local` | Giving/finance records and limited lookup workflows |
| Leader | `leader@church.local` | Members, groups, growth, events, and attendance without giving visibility |

## Enhanced MVP Capabilities

- **People-centered member profiles:** contact details, household, group/cell, leader/upline, disciples, growth history, recent attendance, pastoral notes, and finance summary only for permitted roles.
- **Families / households:** create households, assign members, and show household context in member records.
- **Groups / cells:** coordinators, member assignments, discipleship links, and cell-health summaries.
- **Attendance:** event attendance for worship, cell group, encounter, outreach, retreat, prayer, seminar, and other events.
- **Follow-up watch:** identifies members absent from recent event windows.
- **Giving / finance privacy:** giving records are restricted to Super Admin, Head Pastor, and Finance Staff.
- **First-run trust cues:** setup mode, demo-data flag, safer reset wording, and backup/privacy guidance in Settings.

## Demo Data

`php artisan migrate --seed` creates a realistic pilot dataset:

- demo users for each main role
- members across visitor, attendee, and member statuses
- growth-stage history from new through leader-ready
- households with contact notes
- groups/cells with coordinators and upline links
- worship, cell group, encounter, and outreach events
- attendance records and giving records tied to event attendees
- `demo_data_loaded=true` so the UI can warn users before entering real church data

To reset local data and reseed:

```powershell
docker compose exec backend php artisan migrate:fresh --seed
```

## API Overview

All protected routes require `Authorization: Bearer <token>`.

| Area | Endpoints |
| --- | --- |
| Auth | `POST /api/login`, `POST /api/logout`, `GET /api/user` |
| Dashboard | `GET /api/dashboard` |
| People | `/api/members`, `/api/members/{member}/growth-logs`, `/api/members/{member}/attendance` |
| Households | `/api/households` |
| Groups / Cells | `/api/groups` |
| Events / Attendance | `/api/events`, `/api/events/{event}/attendance`, `/api/events/{event}/attendance-summary`, `/api/attendance/absent-members` |
| Giving | `/api/giving-records` |
| Users / Roles | `/api/users` |
| Settings | `/api/settings`, `/api/settings/reset-church`, `/api/settings/load-demo-data` |

Role restrictions are enforced server-side. Finance routes are limited to Super Admin, Head Pastor, and Finance Staff. Reset/demo-load actions require Super Admin.

## Development Notes

- PHP/Artisan commands run inside Docker: `docker compose exec backend php artisan ...`
- Frontend proxies `/api` to the backend in dev through `frontend/vite.config.ts`
- Local `.env` for backend is optional when using Docker because env vars are set in `docker-compose.yml`
- Use `npm run build` before handing off frontend changes

## Project Structure

```text
church-portal/
├── backend/          # Laravel API
├── frontend/         # React SPA
├── docker-compose.yml
└── plan.md           # Product roadmap notes
```
