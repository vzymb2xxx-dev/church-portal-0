---
name: debug-docker-laravel-env-mount
description: Diagnose login/API failures in Docker-based Laravel apps caused by mounted .env files overriding Docker environment variables (e.g., DB_HOST mismatch).
source: auto-skill
extracted_at: '2026-06-17T18:14:12.952Z'
---

# Debug Docker Laravel .env Mount Override

When a Laravel app runs inside Docker and its source directory is **volume-mounted** into the container, the `.env` file on the host machine is also mounted — and it can **override Docker `environment` vars** set in `docker-compose.yml`. This causes runtime DB connection failures (and similar config mismatches) that are invisible to `artisan tinker` but fatal to `artisan serve`.

## Symptoms

- Login always fails with "invalid credentials" even when user/password are correct
- Any API endpoint that queries the database returns a 500 with `SQLSTATE[HY000] [2002] Connection refused`
- The error message reveals the **wrong host** (e.g., `Host: 127.0.0.1` instead of the Docker service name like `mysql`)
- `artisan tinker` commands work fine (they read Docker env vars), but HTTP requests through `artisan serve` fail (they read the mounted `.env`)

## Investigation Procedure

1. **Read all auth code** — controller, model, frontend API layer, routes. If the code is structurally sound, the issue is likely environmental, not logical.

2. **Read environment configs** — `backend/.env`, `docker-compose.yml` (check `environment` section and `volumes` mounts), `config/cors.php`, `config/sanctum.php`.

3. **Test the API directly with `curl`** (from the host machine to the Docker-published port). This reveals the actual runtime error with full stack trace — the browser/frontend only shows a generic "invalid credentials" message.

4. **Compare the error's reported host** against what it should be. If the error says `Host: 127.0.0.1` but Docker sets `DB_HOST: mysql`, the mounted `.env` file is overriding the Docker env var.

5. **Verify inside the container**:
   - `docker compose exec backend cat /var/www/html/.env | grep DB_HOST` — shows what the mounted `.env` actually contains
   - `docker compose exec backend php artisan tinker --execute="echo config('database.connections.mysql.host');"` — shows what tinker resolves (may differ from runtime)

6. **Fix**: Change the `.env` file on the host to use the Docker service name (e.g., `DB_HOST=mysql`). Also update `.env.example` so future clones start correct. Restart the container (`docker compose restart backend`).

7. **Verify**: `curl` the login endpoint and then `/api/user` with the returned token — both must succeed.

## Why This Happens

Laravel's `Dotenv` library loads `/var/www/html/.env` from the filesystem. When `docker-compose.yml` mounts `./backend:/var/www/html`, the host's `.env` becomes the container's `.env`. Docker `environment` vars are set in `$_ENV`, but `artisan serve` spawns a long-running PHP process that may resolve `env()` from the `.env` file first (depending on Dotenv version and mutable mode). The safest approach is to **keep `.env` consistent with the Docker context** rather than relying on Docker env var overrides.

## Common Overrides to Watch

| Var | Local dev value | Docker value |
|-----|----------------|--------------|
| `DB_HOST` | `127.0.0.1` | `mysql` (service name) |
| `DB_PORT` | `3306` | `3306` (same, but verify) |
| `REDIS_HOST` | `127.0.0.1` | `redis` (service name) |
| `MEMCACHED_HOST` | `127.0.0.1` | `memcached` (service name) |

## Other Checks During This Investigation

- **CORS `supports_credentials`** — must be `true` when using Bearer token auth across origins (not needed with Vite proxy in dev, but required for production/deployed builds)
- **Frontend `.env`** — verify it contains actual VITE_ config, not garbage (e.g., `npm install` from a copy-paste accident)
- **Sanctum `stateful` domains** — include the frontend dev server origin (e.g., `localhost:5173`)
