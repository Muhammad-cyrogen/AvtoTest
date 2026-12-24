# SPRINT 3 — auth

**Maqsad:** Email + parol va Google orqali kirishni yoqish, Mehmon / Foydalanuvchi / Admin rollarini ajratish va shaxsiy kabinetni ishga tushirish.

**Savol:** Kim kirdi?

## Tasklar

- [x] Supabase Auth orqali Email + parol (ro'yxatdan o'tish, kirish, parolni tiklash) va Google OAuth kirish sahifalarini qurish
- [x] Yangi foydalanuvchi ro'yxatdan o'tganda `profiles` yozuvini avtomatik yaratish (`role = user`, bo'sh `plan` maydoni bilan) va sessiya saqlanishini ta'minlash
- [x] Mehmon cheklovini joriy qilish: ro'yxatdan o'tmagan foydalanuvchi faqat 1 ta sinov imtihoni yoki 20 ta savol ishlay oladi, keyin kirish/ro'yxatdan o'tish oynasi chiqadi
- [x] Supabase RLS qoidalarini barcha jadvallarga yozish: har foydalanuvchi faqat o'z tarixi, profili va saqlangan savollarini ko'radi; admin panel marshrutlari faqat `admin` roliga ochiladi
- [x] Shaxsiy kabinet va profil sahifasini qurish: ism, profil rasmi (Supabase Storage), tanlangan til, ishlangan testlar soni, to'g'ri javoblar foizi, testlar tarixi va eng ko'p xato qilingan mavzular

## Qabul mezoni

- Email + parol yoki Google bilan kirish va chiqish ishlaydi, sahifa yangilanganda sessiya saqlanib qoladi
- Mehmon 20 ta savoldan (yoki 1 ta sinov imtihonidan) keyin keyingi testni boshlamoqchi bo'lganda tizimga kirish so'raladi
- Ro'yxatdan o'tgan foydalanuvchi shaxsiy kabinetda o'z test tarixi va statistikasini ko'radi, `/admin` sahifasiga esa kira olmaydi

## Hisobot

- 2026-12-24: S3 yakunlandi — Email/Google Auth, profiles triggeri, avatars Storage, RLS, mehmon limiti, /admin himoyasi va shaxsiy kabinet qurildi (supabase/migrations/003_sprint3_auth.sql, src/pages/AuthPage.tsx, src/pages/ProfilePage.tsx, src/pages/AdminGuardPage.tsx, src/lib/guestLimit.ts)

## Handoff

Keyingi: SPRINT 4 — chuqurlik (`sprints/SPRINT-4-chuqurlik.md`) — imtihon paytida javob kalitlarini yashiradigan server-side RPC funksiyalarini yozish.
Keyin: rasmiy va erkin imtihon simulyatori, taymer, uzilishdan davom ettirish va chala imtihon (`tugallanmagan`) qoidasini ulash.
Oxirida: xatolar ustida ishlash oqimi va savol shikoyati (`question_reports`) formasini qo'shish.

---

*Avto Akademiya · projectbuilder plugin bilan yaratilgan*
