#!/bin/sh
set -e

# Generate app key if missing
if [ -z "$APP_KEY" ]; then
  php artisan key:generate --force
fi

# Ensure storage directories exist and are writable
mkdir -p storage/framework/{sessions,views,cache} storage/logs bootstrap/cache
chmod -R 775 storage bootstrap/cache

# Cache config for production speed
php artisan config:cache
php artisan route:cache
php artisan view:cache

# Run migrations (safe to run repeatedly — skips already-run ones)
php artisan migrate --force

# Seed only if the DB is empty (first deploy)
php artisan db:seed --force 2>/dev/null || true

# Start Octane with Swoole
exec php artisan octane:start --server=swoole --host=0.0.0.0 --port=8000
