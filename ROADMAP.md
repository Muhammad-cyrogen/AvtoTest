# ROADMAP — Avto Akademiya

## 1. Magistral

| Sprint | Savol | Natija (Avto Akademiya'da) |
|--------|-------|----------------------------|
| S1 — kesim (yakunlandi) | Ishlaydimi? | React + Vite + Supabase skeleti; 4 ta namunaviy savol bilan test yechish, javob yuborish, bazaga saqlash va natija+izoh ekrani ishlaydi |
| S2 — xotira (yakunlandi) | Eslab qoladimi? | To'liq ma'lumot modeli (mavzular, savollar, rasmlar, saqlanganlar, shikoyatlar), Supabase Storage rasmlari, 3 til (UZ lotin/kirill transliteratsiya + RU) va barcha test turlari filtri ishlaydi |
| S3 — auth (yakunlandi) | Kim kirdi? | Email + parol (tiklash bilan) va Google orqali kirish; Mehmon (1 imtihon / 20 savol limiti), Foydalanuvchi va Admin rollari; shaxsiy kabinet, tarix va RLS himoyasi ishlaydi |
| S4 — chuqurlik (yakunlandi) | Haqiqiy hayotda chidaydimi? | Rasmiy va erkin imtihon simulyatori, server-side javob tekshiruvi (kalitlar yashirin), vaqt hisoblagichi, uzilishdan davom ettirish, chala imtihon qoidasi va xatolar ustida ishlash |
| S5 — admin (yakunlandi) | Boshqarib bo'ladimi? | Admin paneli: savollarni qo'lda qo'shish/tahrirlash/o'chirish, Excel/CSV ommaviy import, rasmiy imtihon sozlamalari va foydalanuvchi shikoyatlarini tuzatish |
| S6 — ishga-tushirish (yakunlandi) | Odamlar foydalana oladimi? | Vercel'ga deploy, xavfsizlik/RLS yakuniy tekshiruvi, dastlabki YHQ savollar bazasini yuklash, zaxira nusxa va birinchi sinov foydalanuvchilarini qabul qilish |

## 2. Tarmoqlar

- **UZ lotin <-> UZ kirill avtomatik transliteratsiya** — S2'da interfeys va savollar uchun avtomatik o'girish moduli yoziladi.
  *Sabab:* Blok 3'da UZ lotin va kirillni alohida kiritmasdan avtomatik transliteratsiya qilish, faqat RU'ni alohida saqlash tanlangan.
- **Server-side javob kaliti himoyasi** — S4'da imtihon javoblarini tekshirish Supabase RPC orqali bajariladi.
  *Sabab:* Blok 5'da imtihon tugamaguncha to'g'ri javob kalitlari klientga oshkor bo'lmasligi shart qilib qo'yilgan.
- **Xato savol haqida shikoyat oqimi** — S4/S5'da savol tagidagi tugmadan admin panelga shikoyat tushishi va tuzatilishi.
  *Sabab:* Blok 5'da savolda xato topilsa foydalanuvchi xabar berishi va admin tuzatishi belgilangan.
- **Kelajak Premium uchun `plan` maydoni** — S2/S3'da profil jadvalida bo'sh `plan` maydoni qoldiriladi.
  *Sabab:* Blok 4'da v1 to'liq bepul, lekin v2'da oylik/kurslik Premium obuna qo'shishga arxitektura tayyor bo'lishi aytilgan.

## 3. Kelajak (v2+)

- Google orqali kirish (OAuth — `signInWithGoogle` servisi tayyor, Google Cloud va Supabase'da yoqish kerak)
- 3D vizual o'rganish sahnalari (3D chorrahalar, piyodalar o'tish joylari, Three.js animatsiyalari)
- AI Mentor (Google Gemini va universal AI provayder arxitekturasi — xatolarni tushuntirish, shaxsiy tavsiyalar, shikoyat qilingan savollarni tekshirish)
- Reyting (kunlik/haftalik/umumiy), kunlik streak, yutuqlar, medallar va ichki sertifikatlar
- Yo'l belgilari va YHQ nazariy darslik sahifalari
- PDF OCR/AI orqali savol importi va AI tarjima moderatsiyasi
- Super Admin va Moderator rollari, kengaytirilgan statistika va audit log
- Offline testlar, PWA va telefonga o'rnatish
- Premium obunalar, pullik maxsus test paketlari va Click/Payme to'lov integratsiyasi (`tolov` sprinti)
- Telegram bot / eslatma bildirishnomalari (`bildirishnoma` / `telegram` sprintlari)

---

*Avto Akademiya · projectbuilder plugin bilan yaratilgan*
