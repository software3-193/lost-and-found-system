# Lost & Found — Docker

    docker compose up --build -d      # أول مرة (بناء + تشغيل)
    docker compose up -d              # لاحقاً
    docker compose logs -f backend    # متابعة السجلات
    docker compose down               # إيقاف (البيانات تبقى)
    docker compose down -v            # إيقاف + حذف كل البيانات

- الموقع:  http://localhost:8080
- الـ API: http://localhost:8000/api/meta
- مدير: admin@lostfound.test / Admin@12345
- طالب: student@lostfound.test / Student@12345
