# Maket Brifi — Avto Akademiya (Google Stitch / Prototip)

## Mahsulot haqida
**Avto Akademiya** — O'zbekistonda haydovchilik guvohnomasini birinchi marta olayotgan nomzodlar uchun YHQ (Yo'l harakati qoidalari) test va rasmiy imtihon simulyatori veb-platformasi. Asosiy qiymati: javobni shunchaki yodlatish emas, har bir savoldan keyin aniq va tushunarli YHQ qoida izohini berish va xatolar ustida ishlash.

**Til:** Barcha UI matnlari **lotin o'zbek tilida** bo'lsin (kirill belgilar ishlatilmasin, faqat til tanlagichda `UZ Lat` / `UZ Kir` / `RU` yozuvi bo'lishi mumkin).

## Platforma va o'lcham
- Brauzer veb-ilovasi: **keng ekran (`1280px`)** + **telefon ko'rinishi (`390px`)** responsive maket.

## Qat'iy dizayn tizimi (faqat shu tokenlardan foydalanilsin)
- **Taassurot:** Duolingo'dagidek tushunarli, keng havo va aniq javob qayta aloqasi, lekin haydovchilik imtihoniga mos ishonchli va iliq ustoz uslubi (o'yinchoq maskotsiz).
- **Ranglar:**
  - Fon (`fon`): `#FAFAF7`
  - Karta / sirt (`sirt`): `#FFFFFF`
  - Asosiy matn (`matn`): `#182230`
  - Ikkinchi darajali matn (`matn-ikkinchi`): `#475467`
  - Asosiy tugma / faol holat (`asosiy`): `#1D4ED8` (hover `#1E40AF`)
  - Urg'u / YHQ izohi (`urg'u`): `#B45309` (och fon `#FEF3C7`)
  - To'g'ri javob / O'tdi (`muvaffaqiyat`): `#15803D` (och fon `#DCFCE7`)
  - Noto'g'ri javob / Yiqildi / Xato (`xato`): `#B91C1C` (och fon `#FEE2E2`)
  - Chegara (`chegara`): `#E4E2DA`
- **Shriftlar:** Sarlavhalar `Nunito` (700/800), asosiy matn `Inter` (400/500/600). O'lchamlar: `32px / 24px / 18px / 16px / 14px`.
- **Radiuslar:** Tugma va input `12px`, karta `16px`, kichik nishon `8px`, pill `999px`.
- **Komponent uslubi:** Sof oq kartalar `1.5px #E4E2DA` chegara bilan, asosiy tugmalarda pastki `2px` chuqurlik chizig'i, javob kartalari katta va bosishga qulay.

## Ekranlar (FAQAT shu 6 ta ekran — ortiqcha ekran va admin panel qo'shilmaydi)

### 1. Bosh sahifa
- Yuqori panel: "Avto Akademiya" logotipi, til tanlagich (`UZ Lat` | `UZ Kir` | `RU`), "Kirish" yoki "Shaxsiy kabinet" tugmasi.
- Qahramon (hero) bloki: "YHQ qoidalarini tushunib o'rganing va imtihondan birinchi urinishda o'ting", asosiy tugma "Rasmiy imtihonni boshlash" va ikkinchi darajali tugma "Mavzu bo'yicha o'rganish".
- Mehmon eslatma lentasi (`#FEF3C7` fon): "Mehmon rejimi: 1 ta sinov imtihoni (20 ta savol) bepul qoldi."
- 6 ta test turi kartasi (3x2 grid desktopda, 1 ustun telefonda):
  1. Mavzular bo'yicha (24 mavzu · 480 savol)
  2. Aralash test (tasodifiy 20 savol)
  3. Yo'l belgilari (7 toifa · 140 savol)
  4. Rasmli savollar (chorraha va vaziyatlar)
  5. Xato qilinganlar (4 ta xato savol)
  6. Saqlanganlar (6 ta saqlangan savol)
- Pastki huquqiy eslatma: "Bu rasmiy davlat imtihoni emas — nazariy imtihonga tayyorlanish uchun o'quv simulyatori."

### 2. Mavzu va rejim tanlash
- Orqaga tugmasi + sarlavha "Mavzular bo'yicha test".
- Rejim tanlagich kartalari: "O'rganish (darhol izoh)" | "Rasmiy imtihon (20 savol · 25 daqiqa)" | "Erkin imtihon (savol soni va vaqtni tanlang)".
- 5 ta namunaviy mavzu qatori (savollar soni va o'zlashtirish foizi bilan):
  1. Chorrahalardan o'tish qoidalari (35 savol · 72%)
  2. Yo'l belgilari va chiziqlari (40 savol · 85%)
  3. Tezlik cheklovlari va quvib o'tish (28 savol · 60%)
  4. To'xtash va to'xtab turish qoidalari (22 savol · 90%)
  5. Birinchi tibbiy yordam asoslari (18 savol · 0%)
- Pastda asosiy tugma: "Testni boshlash".

### 3. Test yechish ekrani (Motor amal)
- Chalg'ituvchi navigatsiyasiz toza yuqori holat satri: "Chiqish", progress chizig'i va "3 / 20", imtihon rejimida taymer "22:14".
- Savol raqamlari mini-navigatsiyasi (1..20: yechilgan, faol, to'g'ri/noto'g'ri).
- Savol kartasi:
  - Namunaviy savol: "Teng ahamiyatli chorrahaga bir vaqtda oq va ko'k avtomobil yaqinlashdi. Qaysi haydovchi birinchi bo'lib harakatlanish huquqiga ega?"
  - Chorraha chizmasi uchun rasm joyi (16:9).
  - 4 ta katta javob varianti kartasi (A, B, C, D). O'rganish rejimida javob bosilganda to'g'ri javob yashil (`#DCFCE7` / `#15803D`), noto'g'ri javob qizil (`#FEE2E2` / `#B91C1C`) ko'rsatiladi.
  - Darhol ochiladigan YHQ qoida izohi kartasi (`#FEF3C7` fon, `#B45309` chap chiziq): sarlavha "Nega aynan bu javob to'g'ri?" va izoh: "YHQ 100-bandiga ko'ra, teng ahamiyatli yo'llar kesishmasida haydovchi o'ng tomondan yaqinlashayotgan transport vositasiga yo'l berishi shart."
- Savol tagida 2 ta ixcham tugma: "Saqlash" va "Xato haqida xabar berish".
- Pastki panel: "Oldingi", "Keyingi" va "Testni yakunlash".

### 4. Natija va xatolar tahlili
- Yuqori natija kartasi: "Imtihondan o'tdingiz!" (`#15803D` / `#DCFCE7` nishon) yoki "Yiqildingiz", yirik ball `18 / 20 (90%)`, to'g'ri: 18, noto'g'ri: 2, sarflangan vaqt: `14:32`.
- Asosiy harakat tugmasi: "Xatolar ustida ishlash (2 ta savol)", ikkinchi darajali: "Qayta urinish", "Bosh sahifaga".
- Filtr tablari: "Faqat xatolar (2)" | "Barchasi (20)".
- Har savol tahlili kartasi: savol matni, sizning javobingiz (qizil), to'g'ri javob (yashil), batafsil YHQ qoida izohi, "Saqlash" va "Xato haqida xabar berish".

### 5. Shaxsiy kabinet
- Profil kartasi: avatar, ism ("Sardor Karimov"), email (`sardor@example.uz`), tanlangan til (`UZ Lotin`), "Tahrirlash" va "Chiqish".
- 3 ta statistika kartasi: "Yechilgan testlar: 14", "O'rtacha aniqlik: 84%", "Xato savollar: 4".
- Tablar: "Xatolarim (4)" | "Saqlanganlar (6)" | "Tarix (14)".
- Tarix qatorlarida "O'tdi", "Yiqildi" hamda "Tugallanmagan" holatlari ko'rinsin.
- Bitta bo'sh holat / yuklanmoqda / xato misoli (masalan, "Saqlanganlar" bo'sh bo'lganda yoki xato banneri).

### 6. Kirish va ro'yxatdan o'tish
- Markazlashtirilgan toza karta (`440px` kenglik).
- Mehmon limiti eslatmasi (agar limitdan o'tib kelgan bo'lsa): "Sinov testi tugadi. Cheksiz testlar va xatolar tarixi uchun tizimga kiring."
- "Kirish" / "Ro'yxatdan o'tish" o'tkazgichi.
- "Google orqali kirish" tugmasi.
- Email va Parol inputlari, "Parolni unutdingizmi?" havolasi, asosiy tugma "Kirish".

## O'tishlar (Motor yo'li)
1. Bosh sahifa → [Mavzular bo'yicha] → Mavzu va rejim tanlash
2. Mavzu va rejim tanlash → [Testni boshlash] → Test yechish ekrani
3. Test yechish ekrani → [Testni yakunlash] → Natija va xatolar tahlili
4. Natija va xatolar tahlili → [Xatolar ustida ishlash] → Test yechish ekrani
5. Bosh sahifa → [Shaxsiy kabinet] → Shaxsiy kabinet; [Kirish] → Kirish va ro'yxatdan o'tish

## Qoidalar
- Faqat yuqoridagi 6 ta ekran chizilsin, ortiqcha ekran va admin panel qo'shilmasin.
- Rang va shriftlar faqat `DESIGN.md` tizimidan olinsin.
