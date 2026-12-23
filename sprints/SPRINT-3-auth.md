# SPRINT 3 — auth

**Maqsad:** Email + parol va Google orqali kirishni yoqish, Mehmon / Foydalanuvchi / Admin rollarini ajratish va shaxsiy kabinetni ishga tushirish.

**Savol:** Kim kirdi?

## Tasklar

- [ ] Supabase Auth orqali Email + parol (ro'yxatdan o'tish, kirish, parolni tiklash) va Google OAuth kirish sahifalarini qurish
- [ ] Yangi foydalanuvchi ro'yxatdan o'tganda `profiles` yozuvini avtomatik yaratish (`role = user`, bo'sh `plan` maydoni bilan) va sessiya saqlanishini ta'minlash
- [ ] Mehmon cheklovini joriy qilish: ro'yxatdan o'tmagan foydalanuvchi faqat 1 ta sinov imtihoni yoki 20 ta savol ishlay oladi, keyin kirish/ro'yxatdan o'tish oynasi chiqadi
- [ ] Supabase RLS qoidalarini barcha jadvallarga yozish: har foydalanuvchi faqat o'z tarixi, profili va saqlangan savollarini ko'radi; admin panel marshrutlari faqat `admin` roliga ochiladi
- [ ] Shaxsiy kabinet va profil sahifasini qurish: ism, profil rasmi (Supabase Storage), tanlangan til, ishlangan testlar soni, to'g'ri javoblar foizi, testlar tarixi va eng ko'p xato qilingan mavzular

## Qabul mezoni

- Email + parol yoki Google bilan kirish va chiqish ishlaydi, sahifa yangilanganda sessiya saqlanib qoladi
- Mehmon 20 ta savoldan (yoki 1 ta sinov imtihonidan) keyin keyingi testni boshlamoqchi bo'lganda tizimga kirish so'raladi
- Ro'yxatdan o'tgan foydalanuvchi shaxsiy kabinetda o'z test tarixi va statistikasini ko'radi, `/admin` sahifasiga esa kira olmaydi

## Hisobot

<!-- reporter to'ldiradi -->

## Handoff

<!-- reporter to'ldiradi -->

---

*Avto Akademiya · projectbuilder plugin bilan yaratilgan*
