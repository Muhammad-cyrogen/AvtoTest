# SPRINT 1 — kesim

**Maqsad:** Motor amalni (test yechish) boshidan oxirigacha bitta vertikal kesimda ishlatib ko'rish — savol ko'rsatish, javob yuborish, Supabase'ga saqlash va natija hamda qoida izohini chiqarish.

**Savol:** Ishlaydimi?

## Tasklar

- [x] React + Vite (TypeScript) va Tailwind CSS loyiha skeletini yaratish, Supabase klientini `.env` orqali ulash va lokal ishga tushirish
- [x] Supabase PostgreSQL'da minimal jadvallar (`questions`, `question_options`, `test_attempts`) va 4 ta namunaviy YHQ savolini (izohlari bilan) seed qilish
- [x] Bosh sahifa va test yechish ekranini qurish (savol matni, 3–4 ta javob varianti, oldingi/keyingi tugma, yakunlash) — `DESIGN.md` mavjud bo'lsa rang va komponentlarni shundan olish
- [x] Tanlangan javoblarni Supabase'dagi `test_attempts` jadvaliga saqlash va yakuniy natija ekranida to'g'ri/noto'g'ri soni hamda har savolning YHQ izohini ko'rsatish

## Qabul mezoni

- Brauzerda bosh sahifa ochiladi va "Testni boshlash" tugmasi bosilganda Supabase'dan 4 ta YHQ savoli yuklanadi
- Foydalanuvchi barcha savollarga javob belgilab testni yakunlaganda urinish Supabase bazasiga yoziladi
- Natija ekranida to'g'ri/noto'g'ri javoblar soni va har bir savolning qoida izohi aniq ko'rinadi

## Hisobot

- 2026-12-23: dizayn bosqichi yakunlandi — "Iliq Akademiya" dizayn tizimi (yorug'/tungi rejim) va Stitch'da 10 ta ekran maketi tayyorlandi (dizayn-tz.md, DESIGN.md, .projectbuilder/maket-brif.md)
- 2026-12-23: S1 frontend skeleti, DESIGN.md asosida Bosh sahifa/Test/Natija ekranlari, Supabase klienti va 001_sprint1_kesim.sql migratsiyasi yozilib build tekshirildi (src/, supabase/migrations/001_sprint1_kesim.sql)
- 2026-12-23: S1 yakunlandi — Supabase loyihasi (bxonivpebmznnhavhehs) sozlandi, 4 ta savol seed qilindi, .env ulandi va jonli brauzerda barcha qabul mezonlari tasdiqlandi (src/, supabase/migrations/001_sprint1_kesim.sql)

## Handoff

Keyingi: SPRINT 2 — xotira (`sprints/SPRINT-2-xotira.md`) ni boshlash.
Supabase'da qolgan jadvallar (`categories`, `attempt_answers`, `saved_questions`, `question_reports`, `exam_settings`, `profiles`) va Storage bucket qo'shiladi.
Eslatma: `DECISIONS.md` qaroriga ko'ra v1'da faqat `UZ Lat <-> UZ Kir` transliteratsiya qilinadi (`RU` v2'ga o'tkazilgan).

---

*Avto Akademiya · projectbuilder plugin bilan yaratilgan*
