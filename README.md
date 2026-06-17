# Church Portal

A lightweight church management MVP for tracking **members**, **small groups**, **growth paths**, and a simple **dashboard**. Built as a modern replacement for legacy church CRM workflows — neutral language, no heavy hierarchy.

## Stack

- **Backend:** Laravel 13 API with Sanctum token auth
- **Frontend:** React + TypeScript + Vite + Tailwind CSS v4
- **Database:** MySQL 8 (via Docker)

## Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (for MySQL + Laravel backend)
- [Node.js](https://nodejs.org/) v18+ (v24 recommended) and npm

## Quick start

### 1. Start backend + database

From the project root:

```powershell
copy backend\.env.example backend\.env
docker compose up -d --build
```

Generate an app key and run migrations (first time only):

```powershell
docker compose exec backend php artisan key:generate
docker compose exec backend php artisan migrate --seed
```

The API is available at **http://localhost:8000**.

### 2. Start frontend

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

### Default admin credentials

| Field    | Value                 |
| -------- | --------------------- |
| Email    | `admin@church.local`  |
| Password | `password`            |

## Week 1 API endpoints

All protected routes require `Authorization: Bearer {token}`.

| Method | Endpoint        | Auth     | Description              |
| ------ | --------------- | -------- | ------------------------ |
| POST   | `/api/login`    | Public   | Login, returns token     |
| POST   | `/api/logout`   | Sanctum  | Revoke current token     |
| GET    | `/api/user`     | Sanctum  | Current authenticated user |
| GET    | `/api/members`  | Sanctum  | List all members         |
| POST   | `/api/members`  | Sanctum  | Create a member          |
| GET    | `/api/groups`   | Sanctum  | List all groups          |
| POST   | `/api/groups`   | Sanctum  | Create a group           |

### Example: login

```powershell
curl -X POST http://localhost:8000/api/login `
  -H "Content-Type: application/json" `
  -d '{"email":"admin@church.local","password":"password"}'
```

## Project structure

```
church-portal/
├── backend/          # Laravel API
├── frontend/         # React SPA
├── docker-compose.yml
└── plan.md           # Full MVP roadmap
```

## Development notes

- PHP/Artisan commands run inside Docker: `docker compose exec backend php artisan ...`
- Frontend proxies `/api` to the backend in dev (see `frontend/vite.config.ts`)
- Local `.env` for backend is optional when using Docker — env vars are set in `docker-compose.yml`
