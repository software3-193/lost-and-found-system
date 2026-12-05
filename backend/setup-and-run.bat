@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo === Lost and Found - Backend API ===
if not exist vendor (
    echo [1/3] composer install ...
    call composer install --no-interaction
    if errorlevel 1 ( echo composer failed. Install Composer from https://getcomposer.org & pause & exit /b 1 )
)
echo [2/3] migrate + seed ...
php artisan migrate --force --seed
if errorlevel 1 ( echo migrate failed. Enable pdo_sqlite and sqlite3 in php.ini & pause & exit /b 1 )
echo [3/3] API running on http://127.0.0.1:8000  (Ctrl+C to stop)
php artisan serve --host=127.0.0.1 --port=8000
