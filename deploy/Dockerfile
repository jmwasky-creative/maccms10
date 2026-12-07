FROM php:7.4-apache

# bullseye is archived; point apt to archive.debian.org
RUN set -ex \
 && sed -i 's/deb.debian.org/archive.debian.org/g' /etc/apt/sources.list \
 && sed -i 's|security.debian.org|archive.debian.org|g' /etc/apt/sources.list \
 && sed -i '/bullseye-updates/d' /etc/apt/sources.list \
 && apt-get update \
 && apt-get install -y --no-install-recommends \
    libfreetype6-dev libjpeg62-turbo-dev libwebp-dev libzip-dev \
 && docker-php-ext-install -j$(nproc) mysqli pdo_mysql zip \
 && docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp \
 && docker-php-ext-install -j$(nproc) gd \
 && a2enmod rewrite headers \
 && sed -i 's#AllowOverride None#AllowOverride All#g' /etc/apache2/apache2.conf \
 && echo "ServerName localhost" >> /etc/apache2/apache2.conf \
 && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
 && apt-get clean && rm -rf /var/lib/apt/lists/*

WORKDIR /var/www/html
EXPOSE 80
CMD ["apache2-foreground"]
