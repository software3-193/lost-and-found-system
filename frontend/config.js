// عنوان الـ Backend API.
// افتراضياً: نفس عنوان الصفحة لكن على المنفذ 8000 (يشتغل مع localhost وعنوان الشبكة والسيرفر).
// لتحديده يدوياً: window.API_URL = 'http://عنوان:8000/api';
window.API_URL = window.API_URL || (location.protocol === 'file:' ? 'http://127.0.0.1:8000' : location.protocol + '//' + location.hostname + ':8000') + '/api';
