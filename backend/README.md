# Backend — Lost & Found API (Laravel 12)

API فقط (JSON). الـ frontend في مجلد منفصل.

## تشغيل سريع (Windows)
دبل كليك على `setup-and-run.bat` (يحتاج PHP 8.2+ و Composer).

## أو يدوياً
    composer install
    php artisan migrate --seed
    php artisan serve --host=127.0.0.1 --port=8000

ملف `.env` و `APP_KEY` وقاعدة SQLite جاهزين. لا تحتاج `storage:link`.

## حسابات جاهزة (من الـ seed)
- مدير: admin@lostfound.test / Admin@12345 (الاسم MOUMEN)
- طالب: student@lostfound.test / Student@12345

## الـ API  (Header: `Authorization: Bearer <token>` + `Accept: application/json`)
| Method | Path | وصف |
|---|---|---|
| POST | /api/register | name, email, password, password_confirmation → token |
| POST | /api/login | email, password → token |
| POST | /api/logout, GET /api/me | |
| GET | /api/meta | الفئات والأنواع (عام) |
| GET | /api/items | q, category, type, from, to, page |
| POST | /api/items | multipart: type,title,category,description,location,event_date,image |
| GET/DELETE | /api/items/{id} | |
| POST | /api/items/{id}/claims | proof |
| GET | /api/my | إعلاناتي وطلباتي |
| GET | /api/admin/stats | مدير |
| GET | /api/admin/claims?status=pending\|approved\|rejected\|all | مدير |
| GET | /api/admin/claims/{id} | مدير |
| POST | /api/admin/claims/{id}/approve (admin_note?) | مدير |
| POST | /api/admin/claims/{id}/reject (admin_note) | مدير |
| GET | /api/admin/items?status=open\|returned\|all | مدير |

## اختبارات
    php artisan test
