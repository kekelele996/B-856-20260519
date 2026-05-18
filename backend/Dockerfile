FROM php:8.2-apache

RUN apt-get update && apt-get install -y \
    libzip-dev \
    unzip \
    && docker-php-ext-install zip pdo pdo_mysql \
    && a2enmod rewrite

COPY api/ /var/www/html/

EXPOSE 80

CMD ["apache2-foreground"]
