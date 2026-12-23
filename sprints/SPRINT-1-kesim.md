# SPRINT 1 — kesim

**Maqsad:** Motor amalni (test yechish) boshidan oxirigacha bitta vertikal kesimda ishlatib ko'rish — savol ko'rsatish, javob yuborish, Supabase'ga saqlash va natija hamda qoida izohini chiqarish.

**Savol:** Ishlaydimi?

## Tasklar

- [ ] React + Vite (TypeScript) va Tailwind CSS loyiha skeletini yaratish, Supabase klientini `.env` orqali ulash va lokal ishga tushirish
- [ ] Supabase PostgreSQL'da minimal jadvallar (`questions`, `question_options`, `test_attempts`) va 4 ta namunaviy YHQ savolini (izohlari bilan) seed qilish
- [ ] Bosh sahifa va test yechish ekranini qurish (savol matni, 3–4 ta javob varianti, oldingi/keyingi tugma, yakunlash) — `DESIGN.md` mavjud bo'lsa rang va komponentlarni shundan olish
- [ ] Tanlangan javoblarni Supabase'dagi `test_attempts` jadvaliga saqlash va yakuniy natija ekranida to'g'ri/noto'g'ri soni hamda har savolning YHQ izohini ko'rsatish

## Qabul mezoni

- Brauzerda bosh sahifa ochiladi va "Testni boshlash" tugmasi bosilganda Supabase'dan 4 ta YHQ savoli yuklanadi
- Foydalanuvchi barcha savollarga javob belgilab testni yakunlaganda urinish Supabase bazasiga yoziladi
- Natija ekranida to'g'ri/noto'g'ri javoblar soni va har bir savolning qoida izohi aniq ko'rinadi

## Hisobot

- 2026-12-23: dizayn bosqichi yakunlandi — "Iliq Akademiya" dizayn tizimi (yorug'/tungi rejim) va Stitch'da 10 ta ekran maketi tayyorlandi (dizayn-tz.md, DESIGN.md, .projectbuilder/maket-brif.md)

## Handoff

Keyingi: `/continue` orqali S1'ni `DESIGN.md` va Stitch maketi asosida boshlash.
Avval React + Vite + Tailwind CSS skeletini yaratib, Supabase klientini `.env` orqali ulang.
Keyin minimal jadvallar va 4 ta namunaviy YHQ savolini seed qilib, bosh sahifa hamda test ekranini quring.

---

*Avto Akademiya · projectbuilder plugin bilan yaratilgan*
