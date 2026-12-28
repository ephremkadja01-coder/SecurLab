FROM php:8.3.38-cli-alpine3.24

RUN docker-php-ext-install pdo_sqlite \
    && addgroup -S -g 10001 securlab \
    && adduser -S -D -H -u 10001 -G securlab securlab \
    && mkdir -p /app \
    && chown -R securlab:securlab /app

WORKDIR /app
COPY --chown=securlab:securlab index.php /app/index.php

USER 10001:10001
EXPOSE 8080
CMD ["php", "-S", "0.0.0.0:8080", "-t", "/app"]
