@echo off
cd /d "%~dp0"
echo Frontend on http://127.0.0.1:5500  (make sure the backend is running on port 8000)
start "" http://127.0.0.1:5500
php -S 127.0.0.1:5500
