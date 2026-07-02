# Docker Compose Specs — Three Levels of Hardening

The current `docker-compose.yml` is a dev-only file with several security and
operational gaps. Below are three progressive compose specifications, each
building on the previous one. Use `docker-compose -f <file> up` to override.

---

## Level 1 — Secure Dev (`docker-compose.secure.yml`)

**Goal:** Fix the critical security and correctness issues from the audit
without changing the dev workflow. Drop-in replacement for the current file.

**What changes from current:**
- Secrets come from `.env` (gitignored), not hardcoded in compose
- `APP_DEBUG=false` by default; opt-in via `APP_DEBUG=true` in `.env`
- Entrypoint runs instead of being overridden by `command`
- Backend gets a healthcheck
- MySQL no longer exposes port to host (connect via container network only)
- `SEED_ON_DEPLOY` env var gates seeding (no auto-seed on every restart)
- Octane config default fixed to `swoole` via env

```yaml
# docker-compose.secure.yml
services:
  mysql:
    image: mysql:8.0
    # No host port exposure — connect via container network
    expose:
      - "3306"
    environment:
      MYSQL_ROOT_PASSWORD: ${DB_PASSWORD:?DB_PASSWORD is required}
      MYSQL_DATABASE: ${DB_DATABASE:-church_portal}
    volumes:
      - mysql_data:/var/lib/mysql
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost", "-uroot", "-p${DB_PASSWORD}"]
      interval: 5s
      timeout: 5s
      retries: 10
    restart: unless-stopped

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    working_dir: /var/www/html
    volumes:
      - ./backend:/var/www/html
      - backend_storage:/var/www/html/storage
    ports:
      - "8000:8000"
    env_file: .env
    environment:
      DB_HOST: mysql
      DB_DATABASE: ${DB_DATABASE:-church_portal}
      DB_USERNAME: root
      DB_PASSWORD: ${DB_PASSWORD:?DB_PASSWORD is required}
      OCTANE_SERVER: swoole
      SEED_ON_DEPLOY: ${SEED_ON_DEPLOY:-false}
    depends_on:
      mysql:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/up"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 15s
    restart: unless-stopped
    # No `command` override — let the entrypoint handle startup

volumes:
  mysql_data:
  backend_storage:
```

**Required `.env` file** (copy from `.env.production.example`, adjust for dev):
```
APP_KEY=                    # auto-generated on first boot
APP_DEBUG=true              # dev only
DB_PASSWORD=secret          # local dev — override in .env for staging/prod
SEED_ON_DEPLOY=true         # set to false after initial seed
```

---

## Level 2 — Staging / Self-Hosted (`docker-compose.staging.yml`)

**Goal:** Production-grade single-host deployment. Frontend containerized,
Redis added, resource limits, separate networks, non-root backend.

**What changes from Level 1:**
- Frontend served from nginx container (no more host `npm run dev`)
- `Dockerfile.prod` used for backend (non-root `app` user)
- Redis container (sessions, cache, queue)
- Explicit resource limits (mem/cpu)
- Separate `frontend` and `backend` networks (frontend proxies API to backend)
- MySQL password uses a non-root app user
- `restart: unless-stopped` on all services
- Named volumes for storage and MySQL data

```yaml
# docker-compose.staging.yml
services:
  mysql:
    image: mysql:8.0
    expose:
      - "3306"
    environment:
      MYSQL_ROOT_PASSWORD: ${DB_ROOT_PASSWORD:?DB_ROOT_PASSWORD is required}
      MYSQL_DATABASE: ${DB_DATABASE:-church_portal}
      MYSQL_USER: ${DB_USERNAME:-church_app}
      MYSQL_PASSWORD: ${DB_PASSWORD:?DB_PASSWORD is required}
    volumes:
      - mysql_data:/var/lib/mysql
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost", "-u$${MYSQL_USER}", "-p$${MYSQL_PASSWORD}"]
      interval: 5s
      timeout: 5s
      retries: 10
    deploy:
      resources:
        limits:
          memory: 512M
    restart: unless-stopped
    networks:
      - backend

  redis:
    image: redis:7-alpine
    expose:
      - "6379"
    command: redis-server --maxmemory 128mb --maxmemory-policy allkeys-lru
    deploy:
      resources:
        limits:
          memory: 192M
    restart: unless-stopped
    networks:
      - backend

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile.prod
    working_dir: /var/www/html
    # No bind mount in staging — image contains the code
    expose:
      - "8000"
    env_file: .env
    environment:
      APP_ENV: ${APP_ENV:-staging}
      APP_DEBUG: "false"
      DB_HOST: mysql
      DB_DATABASE: ${DB_DATABASE:-church_portal}
      DB_USERNAME: ${DB_USERNAME:-church_app}
      DB_PASSWORD: ${DB_PASSWORD:?DB_PASSWORD is required}
      CACHE_STORE: redis
      SESSION_DRIVER: redis
      QUEUE_CONNECTION: redis
      REDIS_HOST: redis
      OCTANE_SERVER: swoole
      OCTANE_HTTPS: "true"
      SEED_ON_DEPLOY: ${SEED_ON_DEPLOY:-false}
    depends_on:
      mysql:
        condition: service_healthy
      redis:
        condition: service_started
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/up"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 20s
    deploy:
      resources:
        limits:
          memory: 512M
          cpus: "1.0"
    restart: unless-stopped
    networks:
      - backend
      - frontend

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    ports:
      - "80:80"
    depends_on:
      backend:
        condition: service_healthy
    deploy:
      resources:
        limits:
          memory: 128M
    restart: unless-stopped
    networks:
      - frontend

volumes:
  mysql_data:

networks:
  backend:
  frontend:
```

**Additional requirements:**
- `.env` with staging values (see `.env.production.example`)
- `VITE_API_URL` baked into frontend build (set during `docker build` or via build arg)
- MySQL port NOT exposed to host — only reachable from backend container

---

## Level 3 — Production (`docker-compose.prod.yml`)

**Goal:** Hardened production deployment on a single VPS with TLS, defense
in depth, and operational best practices.

**What changes from Level 2:**
- Caddy reverse proxy for automatic TLS (Let's Encrypt) and security headers
- Backend container runs read-only filesystem (only storage/ is writable tmpfs)
- `cap_drop: ALL` + minimal `cap_add` on all services
- MySQL tuned with `innodb_buffer_pool_size`, connection limits
- Redis has a password and persistence enabled
- No ports exposed except 80/443 on Caddy
- Separate `acme_data` volume for TLS cert persistence
- `read_only: true` + `tmpfs` for writable dirs on backend
- `no-new-privileges` security option
- Logging driver with size caps (prevents disk fill)

```yaml
# docker-compose.prod.yml
services:
  caddy:
    image: caddy:2-alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
      - caddy_config:/config
    environment:
      DOMAIN: ${DOMAIN:?DOMAIN is required}
      BACKEND_HOST: backend:8000
    depends_on:
      backend:
        condition: service_healthy
      frontend:
        condition: service_started
    deploy:
      resources:
        limits:
          memory: 128M
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL
    cap_add:
      - NET_BIND_SERVICE
    read_only: true
    tmpfs:
      - /tmp
    logging:
      driver: json-file
      options:
        max-size: "10m"
        max-file: "3"
    restart: unless-stopped
    networks:
      - frontend

  mysql:
    image: mysql:8.0
    expose:
      - "3306"
    environment:
      MYSQL_ROOT_PASSWORD: ${DB_ROOT_PASSWORD:?DB_ROOT_PASSWORD is required}
      MYSQL_DATABASE: ${DB_DATABASE:-church_portal}
      MYSQL_USER: ${DB_USERNAME:-church_app}
      MYSQL_PASSWORD: ${DB_PASSWORD:?DB_PASSWORD is required}
    volumes:
      - mysql_data:/var/lib/mysql
    command: >
      --innodb-buffer-pool-size=256M
      --max-connections=50
      --innodb-log-file-size=64M
      --character-set-server=utf8mb4
      --collation-server=utf8mb4_unicode_ci
    healthcheck:
      test: ["CMD", "mysqladmin", "ping", "-h", "localhost", "-u$${MYSQL_USER}", "-p$${MYSQL_PASSWORD}"]
      interval: 10s
      timeout: 5s
      retries: 5
    deploy:
      resources:
        limits:
          memory: 768M
          cpus: "1.5"
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL
    cap_add:
      - CHOWN
      - SETUID
      - SETGID
      - DAC_OVERRIDE
    logging:
      driver: json-file
      options:
        max-size: "10m"
        max-file: "3"
    restart: unless-stopped
    networks:
      - backend

  redis:
    image: redis:7-alpine
    expose:
      - "6379"
    command: >
      redis-server
      --requirepass ${REDIS_PASSWORD:?REDIS_PASSWORD is required}
      --maxmemory 128mb
      --maxmemory-policy allkeys-lru
      --appendonly yes
      --save 60 1000
    volumes:
      - redis_data:/data
    deploy:
      resources:
        limits:
          memory: 192M
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL
    logging:
      driver: json-file
      options:
        max-size: "10m"
        max-file: "3"
    restart: unless-stopped
    networks:
      - backend

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile.prod
    working_dir: /var/www/html
    expose:
      - "8000"
    env_file: .env
    environment:
      APP_ENV: production
      APP_DEBUG: "false"
      DB_HOST: mysql
      DB_DATABASE: ${DB_DATABASE:-church_portal}
      DB_USERNAME: ${DB_USERNAME:-church_app}
      DB_PASSWORD: ${DB_PASSWORD:?DB_PASSWORD is required}
      CACHE_STORE: redis
      SESSION_DRIVER: redis
      QUEUE_CONNECTION: redis
      REDIS_HOST: redis
      REDIS_PASSWORD: ${REDIS_PASSWORD:?REDIS_PASSWORD is required}
      OCTANE_SERVER: swoole
      OCTANE_HTTPS: "true"
      SEED_ON_DEPLOY: "false"
    depends_on:
      mysql:
        condition: service_healthy
      redis:
        condition: service_started
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/up"]
      interval: 15s
      timeout: 5s
      retries: 3
      start_period: 30s
    deploy:
      resources:
        limits:
          memory: 512M
          cpus: "1.0"
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL
    read_only: true
    tmpfs:
      - /tmp:size=64M
      - /var/www/html/storage/framework/sessions:size=32M
      - /var/www/html/storage/framework/views:size=32M
      - /var/www/html/storage/framework/cache:size=32M
      - /var/www/html/storage/logs:size=16M
      - /var/www/html/bootstrap/cache:size=16M
    logging:
      driver: json-file
      options:
        max-size: "10m"
        max-file: "5"
    restart: unless-stopped
    networks:
      - backend
      - frontend

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    expose:
      - "80"
    depends_on:
      backend:
        condition: service_healthy
    deploy:
      resources:
        limits:
          memory: 64M
    security_opt:
      - no-new-privileges:true
    cap_drop:
      - ALL
    cap_add:
      - NET_BIND_SERVICE
    read_only: true
    tmpfs:
      - /tmp
      - /var/cache/nginx
      - /var/run
    logging:
      driver: json-file
      options:
        max-size: "5m"
        max-file: "3"
    restart: unless-stopped
    networks:
      - frontend

volumes:
  mysql_data:
  redis_data:
  caddy_data:
  caddy_config:

networks:
  backend:
    internal: true
  frontend:
```

**Required `Caddyfile`** (placed at project root):
```caddy
{
    email admin@{$DOMAIN}
}

# Security headers + TLS
{$DOMAIN} {
    # Security headers
    header {
        Strict-Transport-Security "max-age=31536000; includeSubDomains; preload"
        X-Content-Type-Options "nosniff"
        X-Frame-Options "DENY"
        Referrer-Policy "strict-origin-when-cross-origin"
        Permissions-Policy "geolocation=(), microphone=(), camera=()"
        -Server
    }

    # API proxy → backend Octane
    handle /api/* {
        reverse_proxy {$BACKEND_HOST}
    }

    # SPA → frontend nginx
    handle {
        reverse_proxy frontend:80
    }
}
```

---

## Level Comparison

| Feature | Current (dev) | Level 1 Secure | Level 2 Staging | Level 3 Prod |
|---|---|---|---|---|
| Secrets in .env | ❌ hardcoded | ✅ | ✅ | ✅ |
| APP_DEBUG=false | ❌ true | ✅ | ✅ | ✅ |
| Entrypoint runs | ❌ overridden | ✅ | ✅ | ✅ |
| Backend healthcheck | ❌ | ✅ | ✅ | ✅ |
| MySQL not exposed | ❌ :3306 | ✅ | ✅ | ✅ |
| Frontend containerized | ❌ | ❌ | ✅ nginx | ✅ nginx |
| Non-root backend | ❌ root | ❌ | ✅ Dockerfile.prod | ✅ |
| Redis | ❌ | ❌ | ✅ | ✅ + password |
| Resource limits | ❌ | ❌ | ✅ | ✅ |
| Separate networks | ❌ | ❌ | ✅ | ✅ + internal |
| TLS / HTTPS | ❌ | ❌ | ❌ | ✅ Caddy |
| Security headers | ❌ | ❌ | ❌ | ✅ Caddy |
| read_only filesystem | ❌ | ❌ | ❌ | ✅ + tmpfs |
| cap_drop: ALL | ❌ | ❌ | ❌ | ✅ |
| no-new-privileges | ❌ | ❌ | ❌ | ✅ |
| Log size caps | ❌ | ❌ | ❌ | ✅ |
| MySQL tuning | ❌ | ❌ | ❌ | ✅ |
| Redis persistence | ❌ | ❌ | ❌ | ✅ AOF |
| Seeding gated | ❌ auto | ✅ env | ✅ env | ✅ off |

---

## Supporting Files (referenced by specs above)

### `.env.production.example`
Already created at project root. Contains all required env vars with
placeholder values and inline comments.

### `backend/Dockerfile.prod`
Already created. Non-root `app` user, `--no-dev` composer install.

### `frontend/Dockerfile`
Already created. Multi-stage: Node build → nginx serve.

### `frontend/nginx.conf`
Already created. SPA fallback, API proxy to backend, static asset caching,
PWA no-cache for sw.js/manifest.

### `backend/.dockerignore`
Already created. Excludes .env, tests, vendor, logs from build context.

### `backend/docker-entrypoint.sh` (modified)
Already updated — seeding now gated by `SEED_ON_DEPLOY` env var instead of
auto-running on every container start.
