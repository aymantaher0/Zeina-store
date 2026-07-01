# نسخة احتياطية — Zeina Natural Products

الهدف: نسخة كاملة شغّالة قبل أي تعديل، عشان نقدر نرجّعها في أي وقت.

## محتوى المجلد

| المجلد/الملف | إيه هو | الحالة |
|---|---|---|
| `images/media/products/` | صور المنتجات (img1–20.png) | ✅ متحفوظة |
| `images/media/hero/` | صورة الهيرو | ✅ متحفوظة |
| `images/media/categories/` | صور الأقسام | ✅ متحفوظة |
| `images/media/articles/` | صور المقالات | ✅ متحفوظة |
| `db/local-public-full.sql` | نسخة الداتا بيز المحلية (بنية + بيانات) | ✅ متحفوظة |
| `db/local-public-data-only.sql` | بيانات الداتا بيز المحلية فقط | ✅ متحفوظة |
| `db/cloud-*.sql` | نسخة الداتا بيز **السحابية الحقيقية** | ⬜ تشغّل `dump-cloud-db.sh` |
| `dump-cloud-db.sh` | سكريبت أخذ نسخة الداتا بيز السحابية | جاهز |

## أخذ نسخة الداتا بيز السحابية (الحقيقية)

> عملية **قراءة فقط** — مش بتأثر على الموقع اللايف إطلاقًا.

```bash
cd "<مجلد المشروع>"
bash backup/dump-cloud-db.sh
```

السكريبت هيطلب:
1. تسجيل دخول Supabase (هيفتح المتصفح).
2. باسوورد الداتا بيز (إنت بس اللي تكتبه).

وهيحفظ ملفات `cloud-schema-*.sql` و `cloud-data-*.sql` في `backup/db/`.

## الكود
الكود كله متتبّع في Git. لأخذ نقطة رجوع آمنة:
```bash
git add -A && git commit -m "backup snapshot before image/caching changes"
git tag backup-before-changes
```

## استرجاع لاحقًا
- الصور: ارفعها لأي Storage/استضافة بنفس المسارات (media/products/… إلخ).
- الداتا بيز: شغّل `cloud-schema-*.sql` الأول ثم `cloud-data-*.sql` على المشروع الجديد.
