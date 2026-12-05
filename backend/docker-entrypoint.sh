#!/bin/sh
set -e
cd /var/www/html

mkdir -p /data

# مفتاح التطبيق: يُولَّد مرة واحدة ويُحفظ داخل الـ volume
if [ -z "$APP_KEY" ]; then
  [ -f /data/app_key ] || echo "base64:$(head -c 32 /dev/urandom | base64)" > /data/app_key
  export APP_KEY="$(cat /data/app_key)"
fi

# ملف قاعدة SQLite
[ -f "$DB_DATABASE" ] || touch "$DB_DATABASE"

php artisan package:discover --ansi
php artisan migrate --force

# بيانات البداية (المدير + أمثلة) تُضاف أول مرة فقط
if [ ! -f /data/.seeded ]; then
  php artisan db:seed --force
  touch /data/.seeded
fi

echo ">>> API ready on port 8000"
cd /var/www/html/public
exec php -d upload_max_filesize=10M -d post_max_size=12M \
  -S 0.0.0.0:8000 /var/www/html/vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php
