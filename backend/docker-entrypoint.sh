#!/bin/sh
set -e

# Generate app key if missing
if [ -z "$APP_KEY" ]; then
  php artisan key:generate --force
fi

# Ensure storage directories exist and are writable (non-root safe)
mkdir -p storage/framework/{sessions,views,cache} storage/logs bootstrap/cache 2>/dev/null || true
chmod -R 775 storage bootstrap/cache 2>/dev/null || true

# Cache config for production speed
php artisan config:cache
php artisan route:cache
php artisan view:cache

# Run migrations (safe to run repeatedly — skips already-run ones)
php artisan migrate --force

# Seed on first boot (no users yet)
USER_COUNT=$(php artisan tinker --execute='echo \App\Models\User::count();' 2>/dev/null || echo "0")
if [ "$USER_COUNT" = "0" ]; then
  echo "First boot: seeding database..."
  php artisan db:seed --force 2>/dev/null || echo "Seeding failed. Run manually: docker compose exec backend php artisan db:seed --force"
else
  echo "Database already seeded, skipping."
   fi

# Start Octane with Swoole
exec php artisan octane:start --server=swoole --host=0.0.0.0 --port=8000
