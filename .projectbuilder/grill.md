# Grill Xulosasi — Avto Akademiya (AvtoTest)

Sana: 2026-12-22

Fokuslangan g'oya: O'zbekistonda haydovchilik guvohnomasini birinchi marta olayotgan nomzodlar uchun javobni shunchaki yodlab olib, asl qoidani tushunmagani sabab imtihonda yiqilish muammosini hal qiladigan — rasmiy imtihon simulyatori, mavzular bo'yicha testlar, har bir savolga aniq qoida izohi va xatolar ustida ishlash tizimiga ega veb-platforma.

## 1. Mahsulot mohiyati
- Motor amal: **test yechish** (o'rganish yoki imtihon rejimida savollarga javob berib, darhol qoida izohini olish).
- Auditoriya: O'zbekistonda haydovchilik guvohnomasini birinchi marta olayotgan avtomaktab o'quvchilari va nazariy imtihonga mustaqil tayyorlanuvchilar.
- Asosiy og'riq: mavjud avtotest sayt/ilovalarida aniq izoh yetishmaydi, nomzodlar javobni yodlab oladi, qoidani tushunmagani uchun imtihonda savol o'zgarsa yiqiladi.
- Asosiy farqi: har bir savolga tushunarli YHQ qoida izohi, rasmiy va erkin imtihon simulyatori, xatolar ustida tizimli ishlash.

## 2. Foydalanuvchilar va rollar
- V1 rollari: **Mehmon**, **Foydalanuvchi**, **Admin** (3 ta rol).
- Kirish usullari: **Email + parol** (parol tiklash bilan) va **Google** orqali kirish.
- Mehmon chegarasi: cheklangan miqdorda (1 ta sinov imtihoni yoki 20 ta savol) test ishlay oladi, qolgani va tarix saqlash uchun kirish talab qilinadi.
- Kontent tasdiqlash: Admin qo'shgan savollar darhol bazaga tushadi va ommaga ko'rinadi.
- Profil tarkibi: ism, email, profil rasmi, tanlangan til va shaxsiy test statistikasi (tarix, xatolar, saqlangan savollar).

## 3. Asosiy oqim
- 5 qadamli oqim: saytga kirib til tanlash -> test turi/rejimini tanlash -> savollarga javob berish (o'rganishda darhol izoh, imtihonda vaqt bilan yakungacha) -> natija va xatolar tahlili -> "Xatolar ustida ishlash".
- Savollar bazasi: admin paneldan qo'lda kiritish + Excel/CSV orqali ommaviy import (rasmlar bilan).
- Imtihon simulyatori: rasmiy imtihon (admin sozlaydigan standart limitlar bilan) hamda erkin imtihon (savol soni va vaqtni foydalanuvchi o'zi tanlaydi).
- Uzilish holati: o'rganish rejimida oxirgi holat saqlanib davom etadi; imtihon rejimida vaqt tugaguncha qaytsa davom etadi, bo'lmasa yakunlanadi.
- V1 test turlari: mavzular bo'yicha, aralash/tasodifiy, yo'l belgilari, rasmli savollar, xato qilinganlar va saqlanganlar.
- Tillar: 3 til (UZ lotin, UZ kirill, RU); UZ lotin va UZ kirill avtomatik transliteratsiya qilinadi, RU alohida kiritiladi.

## 4. Pul va qoidalar
- V1 to'liq bepul; ro'yxatdan o'tgan foydalanuvchilar uchun barcha test va imtihonlar cheksiz.
- Kelajak monetizatsiyasi: v2'da oylik/kurslik Premium obuna (Click/Payme) qo'shish uchun bazada `plan` maydoni oldindan ko'zda tutiladi.
- Chala yakunlangan imtihon: "tugallanmagan" holatida tarixda qoladi, lekin umumiy muvaffaqiyat foiziga ta'sir qilmaydi.

## 5. Chegaralar va xavflar
- V1'ga kirmaydi: 3D sahnalar, AI Mentor, reyting/yutuqlar/sertifikatlar, PDF OCR import, offline/PWA, ko'p bosqichli Moderator/Super Admin rollari, to'lovlar.
- Eng katta xavf: loyiha hajmi haddan tashqari kattalashib, birinchi versiyani oxirigacha yetkaza olmaslik.
- Savollar manbasi: dastlabki savollar bazasi ochiq manbalardan brauzer orqali yig'iladi, saytda o'quv simulyatori ekani ko'rsatiladi.
- Xavfsizlik: foydalanuvchi email/paroli, admin kirish huquqi va imtihon paytida to'g'ri javob kalitlari server tarafdan himoyalanadi.
- Xato savollar: savol tagida "Xato haqida xabar berish" tugmasi bo'ladi, xabar admin panelga tushadi (v1'da admin tuzatadi, v2'da AI yordami qo'shilishi mumkin).

## 6. Platforma va sharoit
- Platforma: brauzerda — telefon, planshet va kompyuterdan moslashuvchan veb-sayt.
- Jamoa: egasi o'zi, AI yordamida quradi (dasturlashda boshlang'ich/o'rta daraja).
- Kutilayotgan yuklama: birinchi yilda asosan sinov — yuztagacha faol foydalanuvchi.
- Byudjet: imkon qadar bepul tariflarda (oyiga 0 dollar) boshlash.
- Tashqi xizmatlar (v1): faqat Google orqali kirish va email parol tiklash (boshqa tashqi API yo'q).

## OCHIQ SAVOLLAR (keyin hal qilamiz)
- Birinchi 3 oydagi aniq muvaffaqiyat ko'rsatkichi (KPI raqami) — ishga tushirishdan oldin (`S6` yoki `critic` bosqichida) aniqlanadi.
- Birinchi 10–50 ta foydalanuvchini jalb qilish kanali — `critic` bosqichida va `S6` (ishga tushirish) sprintida hal qilinadi.
- Ochiq manbalardan olinadigan savollar va rasmlarning mualliflik/dolzarblik tekshiruvi — `critic` bosqichida va savollar bazasini to'ldirish sprintida hal qilinadi.
