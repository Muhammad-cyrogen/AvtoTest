# STACK — Avto Akademiya

Bu stack loyihaning grill javoblariga qarab tavsiya qilingan va 2026-12-22da tasdiqlangan.
O'zgartirish kerak bo'lsa — avval DECISIONS.md'ga sababi bilan yozing.

## Loyiha talablari (stackni nima belgiladi)

- Platforma — brauzerda, telefon, planshet va kompyuterga moslashuvchan veb-sayt.
- Quruvchi tajribasi — yakka egasi, AI yordamida quradi (boshlang'ich/o'rta daraja); bitta til va kam sozlama kerak.
- Yuklama — birinchi yilda sinov bosqichi, yuztagacha faol foydalanuvchi.
- Byudjet — imkon qadar bepul tariflar (oyiga 0 dollar).
- Xavfsizlik — imtihon paytida to'g'ri javob kalitlari server tarafdan yashirin va rol huquqlari RLS bilan himoyalangan bo'lishi shart.
- Ma'lumot tabiati — savollar, 3 til, mavzular, urinishlar, javoblar va shikoyatlar bog'langan relyatsion ma'lumotlar.
- Tashqi xizmatlar — v1'da faqat Google orqali kirish va email parol tiklash.

## Stack

| Qatlam | Texnologiya | Nega aynan shu |
|--------|-------------|----------------|
| Frontend | React + Vite (TypeScript) | Brauzerda tez ishlaydigan veb-ilova; yakka AI-yordamli quruvchi uchun bitta til, eng ko'p misollar va yuqori barqarorlik |
| Dizayn / UI | Tailwind CSS | Telefon, planshet va kompyuterga tez moslashuvchi responsive interfeys qurish uchun |
| Backend / API | Supabase (PostgreSQL RPC + Edge Functions) | Alohida backend server saqlamasdan imtihon javob kalitlarini server tarafda tekshirish va yashirish uchun |
| Ma'lumotlar bazasi | Supabase PostgreSQL | Savollar, mavzular, urinishlar, javoblar va xatolar statistikasi relyatsion jadvallarda aniq bog'lanadi |
| Autentifikatsiya | Supabase Auth | Email + parol (parol tiklash bilan) va Google orqali kirish tayyor holda, bepul tarif ichida |
| Fayl ombori | Supabase Storage | Savol rasmlari va foydalanuvchi profil rasmlarini saqlash uchun |
| Hosting va deploy | Vercel + GitHub | Bepul tarif (oyiga 0 dollar), 100 tagacha sinov foydalanuvchisi uchun yetarli va GitHub'dan avtomatik deploy |

## Arxitektura

**Bitta veb-ilova + BaaS (Supabase)** — v1'da faqat brauzer mijozi bor, shuning uchun alohida backend server qurish va yuritish ortiqcha murakkablik keltiradi. Barcha xavfsiz amallar (rollar tekshiruvi, imtihon javobini tekshirish, mehmon limiti) Supabase PostgreSQL RLS qoidalari va server-side RPC funksiyalar orqali bajariladi. Kelajakda mobil ilova qo'shilsa, ayni Supabase API qatlami qayta ishlatiladi.

## Ko'rib chiqilgan muqobillar

| Muqobil | Nega tanlanmadi |
|---------|-----------------|
| Next.js + alohida Node/Prisma server | V1'da SSR/SEO talab qilinmaydi; alohida server va ORM boshqaruvi yakka AI-yordamli quruvchi uchun ishni murakkablashtiradi |
| Firebase (Firestore) | Savollar, urinishlar, javoblar va zaif mavzular statistikasi relyatsion bog'lanishlarga tayanadi; NoSQL'da filtr va hisobotlar qiyinlashadi |
| Django / Laravel | Ikki xil til va alohida server boshqaruvini talab qiladi; bepul hosting imkoniyatlari cheklangan |

## Nima QO'SHILMAYDI (v1)

- Three.js va 3D kutubxonalar — 3D sahnalar v2+'ga qoldirilgan.
- AI SDK / Gemini API integratsiyasi — AI Mentor va AI tarjima v2+'ga qoldirilgan.
- Redis / kesh / navbat (queue) — yuztagacha foydalanuvchi uchun ortiqcha.
- Docker / Kubernetes / mikroservislar — yakka quruvchi va 0 dollarlik byudjetga mos emas.
- Click / Payme to'lov SDK'lari — v1 to'liq bepul, faqat bazada `plan` maydoni qoldiriladi.

## Ishga tushirish (lokal)

- Node.js (LTS versiya) va npm
- Git
- Zamonaviy veb-brauzer (Chrome / Edge / Firefox)
- Supabase loyihasi (bepul hisob) va `.env` sozlamalari

---

*Avto Akademiya · projectbuilder plugin bilan yaratilgan*
