FROM php:8.4-cli

RUN apt-get update \
    && apt-get install -y --no-install-recommends libzip-dev unzip git libbrotli-dev libssl-dev \
    && docker-php-ext-install pdo_mysql pcntl \
    && pecl install swoole \
    && docker-php-ext-enable swoole \
    && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

# Copy source into the image (Railway doesn't use bind mounts)
COPY . .

# Install PHP dependencies (skip dev tools in production)
RUN composer install --no-dev --optimize-autoloader --no-interaction

# Generate app key if not set, cache config, run migrations on startup
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

# Run as a non-root user for security
RUN groupadd -r app && useradd -r -g app -d /var/www/html -s /bin/bash app \
    && mkdir -p storage/framework/{sessions,views,cache} storage/logs bootstrap/cache \
    && chown -R app:app /var/www/html
USER app

EXPOSE 8000

ENTRYPOINT ["docker-entrypoint.sh"]
