# Frontend — نظام المفقودات
HTML + CSS + JavaScript صرف (بدون npm ولا build). يتصل بالـ Backend عبر الـ API.

## التشغيل
1. شغّل الـ backend أولاً (مجلد backend ← `setup-and-run.bat`).
2. هنا: دبل كليك على `start-frontend.bat` (يفتح http://127.0.0.1:5500).
   بدون PHP: `python -m http.server 5500` أو افتح `index.html` مباشرة بالمتصفح.

لو الـ backend على عنوان ثاني، عدّل `config.js`.

## الملفات
- `index.html` الهيكل · `style.css` التنسيق · `app.js` الصفحات والـ API · `config.js` عنوان الـ API
