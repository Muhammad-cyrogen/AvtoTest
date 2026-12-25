# DECISIONS — Avto Akademiya

Qarorlar jurnali: `sana · qaror · sabab`.

- 2026-12-22 · **Stack: React + Vite (TypeScript), Tailwind CSS, Supabase (PostgreSQL, Auth, Storage, RPC/RLS), Vercel** · Yakka AI-yordamli quruvchi uchun bitta til, 0 dollarlik bepul tariflar, relyatsion baza va server-side javob himoyasi talablariga eng mos (batafsil: STACK.md).
- 2026-12-22 · **Arxitektura: Bitta veb-ilova + BaaS (Supabase)** · V1'da faqat brauzer mijozi bor; alohida backend server yuritmasdan RLS va RPC orqali xavfsizlikni ta'minlash yetarli.
- 2026-12-22 · **S5 va S6 sprintlari: `admin` va `ishga-tushirish`** · V1'da admin panel (qo'lda kiritish + Excel/CSV import + shikoyatlar) va 100 tagacha sinov foydalanuvchisi bilan ommaga chiqish asosiy ustuvorlik.
- 2026-12-22 · **Motor amal: test yechish** · Foydalanuvchining asosiy qiymati — savol yechib, darhol aniq YHQ qoida izohini olish va xatolarini yopish.
- 2026-12-22 · **V1 chegaralari qat'iy toraytirildi** · Eng katta xavf loyiha hajmi kattalashib bitmay qolishi ekani sababli 3D, AI Mentor, reyting/yutuqlar, PDF OCR, offline/PWA va to'lovlar v2+'ga qoldirildi.
- 2026-12-22 · **V1 rollari: Mehmon, Foydalanuvchi, Admin (3 ta rol)** · Moderator va Super Admin v1 uchun ortiqcha; admin qo'shgan savollar darhol bazaga chiqadi.
- 2026-12-22 · **Kirish: Email + parol va Google; Mehmon limiti 1 sinov imtihoni / 20 savol** · Kirish to'sig'ini pasaytirib sinab ko'rish imkonini berish, keyin tarix va cheksiz test uchun ro'yxatdan o'tishga undash.
- 2026-12-22 · **UZ lotin <-> UZ kirill avtomatik transliteratsiya, RU alohida** · Kontent kiritish vaqtini ikki baravar qisqartirish va uch tilda barqaror ishlash uchun.
- 2026-12-22 · **Chala yakunlangan imtihon `tugallanmagan` sifatida saqlanadi** · Tarix yo'qolmaydi, lekin foydalanuvchining umumiy muvaffaqiyat foizini buzmaydi.
- 2026-12-22 · **V1 to'liq bepul, profilda `plan` maydoni qoldiriladi** · Birinchi sinov foydalanuvchilarini to'siqsiz jalb qilish va v2'da Premium obunani bazani buzmasdan qo'shish uchun.
- 2026-12-22 · **Savollar va rasmlarni boshqa saytlardan ko'chirmay, o'zimiz tayyorlaymiz** · Critic 2-raundda mualliflik huquqi da'vosining oldini olish uchun qabul qilindi (Yurist-riskchi e'tirozini yopdi).
- 2026-12-23 · **Maket vositasi: Google Stitch (StitchMCP)** · Foydalanuvchi tanlovi va Antigravity ichida jonli interaktiv ko'rish qulayligi uchun (loyiha: `https://stitch.google.com/projects/10746341236053542700`).
- 2026-12-23 · **V1 tillari: faqat UZ lotin va UZ kirill (`RU` v2'ga o'tkazildi)** · Birinchi versiyada kontent tayyorlash va interfeysni soddalashtirish uchun.
- 2026-12-23 · **V1'da Yorug' va Tungi rejim (Light / Dark mode) qo'llab-quvvatlanadi** · Foydalanuvchi kechki vaqtda test yechganda ko'z qulayligini ta'minlash uchun v1 dizayn tizimiga kiritildi (avvalgi "faqat yorug'" qarori bekor qilindi).
- 2026-12-23 · **Dizayn tizimi tasdiqlandi (Iliq Akademiya — Yorug' va Tungi rejim)** · Duolingo'dagidek tushunarli tartib, iliq va ishonchli ohang, faqat `UZ Lat | UZ Kir` alifbolari va kechki qulaylik uchun Dark mode bilan yakunlandi.
- 2026-12-24 · **Dastlabki baza: 60 ta YHQ savoli, 10 ta kategoriya, 15 ta rasmli savol** · Rasmiy 20 savollik imtihon har safar xilma-xil bo'lishi uchun; barcha savol va SVG belgilar O'zbekiston YHQ ochiq matni asosida o'zimiz tayyorladik (`006_sprint6_seed_questions.sql`).
- 2026-12-24 · **Yangi savol rasmlari `public/question-images/` orqali (Vercel) beriladi** · Storage'ga anon kalit bilan yuklash RLS bilan yopiq; statik fayl tez va bepul. Admin panel orqali yuklanadigan rasmlar avvalgidek Supabase Storage'da qoladi.
- 2026-12-24 · **Fikr yig'ish kanali: sayt ichidagi "Fikr va taklif yuborish" shakli (`public.feedback`)** · Tashqi xizmatsiz, mehmon ham yubora oladi, soatiga 5 ta limit bilan spamdan himoyalangan.
- 2026-12-24 · **Backup: haftalik lokal JSON eksport (`npm run backup`)** · Bepul tarifda avtomatik backup'ni yuklab olish cheklangan; sxema migratsiyalarda, ma'lumotlar `backups/` (git'dan tashqarida).
- 2026-12-24 · **3 oylik KPI: kamida 10 ta faol foydalanuvchi** · Sinov bosqichi uchun realistik maqsad; foydalanuvchi qarori.
- 2026-12-24 · **Birinchi foydalanuvchilar kanali: do'stlar va tanishlar orasida tarqatish** · 0 dollarlik byudjet va 10 kishilik KPI uchun eng tez yo'l; foydalanuvchi qarori.
- 2026-12-25 · **Imtihon rejimida F1–F4 klavishlar va «Keyingi» bosilganda yashil/qizil tasdiqlash** · Foydalanuvchi talabi bilan: imtihonda variantni tanlash (bosish yoki `F1`–`F4`) darhol qulflamaydi — «Keyingi» bosilguncha adashib bosilgan javobni erkin o'zgartirish mumkin; «Keyingi» (yoki boshqa savolga o'tish) bosilganda server tekshiradi va 1–20 qatoridagi raqam darhol yashil/qizil bo'lib qulflanadi (`009_sprint6_exam_instant_status.sql`).
- 2026-12-25 · **V1'da faqat Email + parol (tiklash bilan); Google orqali kirish v2'ga o'tkazildi** · Foydalanuvchi qarori bilan v1'ni tez va xatosiz ishga tushirish uchun `/auth` sahifasidan Google tugmasi vaqtincha yashirildi (`signInWithGoogle` servisi v2 uchun saqlab qolindi).

## OCHIQ SAVOLLAR

- Hozircha ochiq savol yo'q. (KPI va foydalanuvchi kanali 2026-12-24 da yopildi; savol/rasm mualliflik masalasi 2026-12-22 qarori — "o'zimiz tayyorlaymiz" — bilan yopilgan.)

---

*Avto Akademiya · projectbuilder plugin bilan yaratilgan*
