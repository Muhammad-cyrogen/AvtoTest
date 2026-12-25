# SPRINT 6 — ishga-tushirish

**Maqsad:** Platformani Vercel'da ishga tushirish, xavfsizlik va mobil moslashuvni tekshirish, dastlabki YHQ savollar bazasini yuklash va birinchi sinov foydalanuvchilarini qabul qilish.

**Savol:** Odamlar foydalana oladimi?

## Tasklar

- [x] Dastlabki YHQ savollar bazasini (ochiq rasmiy qoidalar asosida, kamida asosiy mavzular va yo'l belgilari bo'yicha izohlari bilan) bazaga yuklash va tekshirish
- [x] Mobil, planshet va kompyuter ekranlarida barcha sahifalarni tekshirish, o'quv simulyatori ekani haqidagi eslatmani (disclaimer) joylashtirish
- [x] Xavfsizlik va RLS yakuniy tekshiruvini o'tkazish: env kalitlar, Google OAuth production URL, imtihon javob kalitlari himoyasi va admin huquqlari
- [x] Loyihani GitHub'dan Vercel'ga ulab deploy qilish va production muhitida to'liq oqimni (mehmon -> ro'yxatdan o'tish -> imtihon -> xatolar -> admin) sinovdan o'tkazish
- [x] Supabase ma'lumotlar bazasi zaxira nusxa (backup/eksport) tartibini va birinchi sinov foydalanuvchilaridan fikr yig'ish kanalini sozlash

## Qabul mezoni

- Vercel production havolasi telefon va kompyuterda xatosiz ochiladi, Google va email orqali kirish ishlaydi
- Haqiqiy foydalanuvchi ro'yxatdan o'tib, kamida bitta to'liq rasmiy imtihon simulyatorini yakunlay oladi va natija shaxsiy kabinetda saqlanadi
- Barcha ochiq savollar (KPI va dastlabki foydalanuvchi kanali) `DECISIONS.md`da yopilgan

## Hisobot

- 2026-12-24: S6 4/5 task bajarildi — 60 ta YHQ savoli va 6 ta SVG belgi, responsive+disclaimer, RLS/xavfsizlik tekshiruvi, backup skripti va fikr modali ulandi (`supabase/migrations/006–008*.sql`, `src/components/FeedbackModal.tsx`, `scripts/backup-db.mjs`, `vercel.json`, `ISHGA-TUSHIRISH.md`)
- 2026-12-25: S6 yakunlandi — production (`avto-akademiya.vercel.app`) desktop/mobil to'liq oqim sinovi, rasm kesh xatosi tuzatildi va migratsiya hujjati yangilandi (`src/components/QuestionImage.tsx`, `ISHGA-TUSHIRISH.md`)

## Handoff

Avto Akademiya v1 barcha 6 sprint (30/30 task) bo'yicha yakunlandi va https://avto-akademiya.vercel.app manzilida ishga tushdi.
Keyingi: sinov foydalanuvchilarini jalb qilib feedback/shikoyatlarni kuzatish, haftalik backup olish va v2 bosqichini (ROADMAP.md) rejalashtirish.

---

*Avto Akademiya · projectbuilder plugin bilan yaratilgan*
