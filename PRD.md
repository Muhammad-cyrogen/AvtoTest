# PRD — Avto Akademiya

## 1. G'oya bir jumlada

O'zbekistonda haydovchilik guvohnomasini birinchi marta olayotgan nomzodlar uchun javobni shunchaki yodlab olib, asl qoidani tushunmagani sabab imtihonda yiqilish muammosini hal qiladigan — rasmiy imtihon simulyatori, mavzular bo'yicha testlar, har bir savolga aniq qoida izohi va xatolar ustida ishlash tizimiga ega veb-platforma.

## 2. Muammo va auditoriya

- **Auditoriya:** O'zbekistonda haydovchilik guvohnomasini birinchi marta olayotgan avtomaktab o'quvchilari va nazariy imtihonga mustaqil tayyorlanuvchilar.
- **Muammo:** Mavjud avtotest sayt va ilovalarida aniq qoida izohi yetishmaydi. Foydalanuvchilar javoblarni yodlab oladi, lekin asl yo'l harakati qoidasini tushunmagani uchun imtihonda savol biroz o'zgarsa yiqiladi.
- **Farqi:** Har bir savolga tushunarli YHQ izohi, rasmiy hamda erkin imtihon simulyatori va xato qilingan savollar ustida tizimli ishlash.

## 3. Motor amal

**Test yechish** — foydalanuvchi o'rganish yoki imtihon rejimida YHQ savollariga javob berib, natija va aniq qoida izohini oladi.

## 4. Rollar va huquqlar

| Rol | Ko'radi | Qila oladi |
|-----|---------|------------|
| **Mehmon** | Bosh sahifa, til tanlash, cheklangan sinov testi (1 ta sinov imtihoni yoki 20 ta savol) | Ro'yxatdan o'tmasdan sinov testini yechish, natija va izohlarni joriy sessiyada ko'rish; limit tugagach ro'yxatdan o'tish |
| **Foydalanuvchi** | Barcha test turlari, rasmiy va erkin imtihon simulyatori, shaxsiy kabinet, tarix, xatolar va saqlangan savollar | Cheksiz test va imtihon yechish, savolni saqlash, xato qilingan savollarni qayta ishlash, profilni yangilash, savoldagi xato haqida shikoyat yuborish |
| **Admin** | Foydalanuvchi ko'radigan hamma narsa + Admin panel, savollar bazasi, foydalanuvchi shikoyatlari va rasmiy imtihon sozlamalari | Savollarni qo'lda qo'shish/tahrirlash/o'chirish, Excel/CSV orqali ommaviy import qilish, rasmiy imtihon parametrlarini o'zgartirish, shikoyatlarni ko'rib tuzatish |

## 5. Asosiy oqim

1. Foydalanuvchi saytga kiradi va interfeys tilini tanlaydi (UZ — Lotin, UZ — Kirill, RU — Rus).
2. Test turini (mavzular bo'yicha, aralash/tasodifiy, yo'l belgilari, rasmli savollar, xato qilinganlar, saqlanganlar) va ishlash rejimini (o'rganish yoki rasmiy/erkin imtihon) tanlaydi.
3. Savollarga javob beradi: o'rganish rejimida har javobdan keyin darhol to'g'ri javob va YHQ izohi chiqadi; imtihon rejimida vaqt hisoblagichi bilan yakungacha yechadi (to'g'ri javob kalitlari server tarafdan yashirin).
4. Yakuniy natija ekranida o'tdi/yiqildi holatini, ballni va har bir xato savolning batafsil izohini ko'radi.
5. "Xatolar ustida ishlash" bo'limi orqali noto'g'ri javob bergan savollarini qayta ishlaydi va shaxsiy kabinetda statistikasini kuzatadi.

## 6. Funksiyalar (v1)

1. **Test va imtihon simulyatori tizimi** — o'rganish (darhol izohli) va imtihon (rasmiy hamda erkin) rejimlari; mavzular, aralash, yo'l belgilari, rasmli, xatolar va saqlanganlar bo'yicha testlar; 3 tilda (UZ lotin/kirill avtomatik transliteratsiya, RU alohida); savol tagida "Xato haqida xabar berish" tugmasi.
2. **Shaxsiy kabinet va autentifikatsiya** — Email + parol (tiklash bilan) va Google orqali kirish; mehmon uchun 1 ta sinov imtihoni / 20 ta savol limiti; profil (ism, email, rasm, til), testlar tarixi, to'g'ri/noto'g'ri statistika, xatolar ro'yxati va saqlangan savollar.
3. **Admin panel va savollar bazasi boshqaruvi** — savollarni qo'lda qo'shish/tahrirlash/o'chirish (rasm va izoh bilan), Excel/CSV orqali ommaviy import, rasmiy imtihon limitlarini sozlash va foydalanuvchi shikoyatlarini tuzatish.

## 7. Ma'lumot modeli

- `profiles` — ro'yxatdan o'tgan foydalanuvchilar profili, roli, tanlangan tili va kelajak obuna rejasi (`plan`).
- `categories` — YHQ test mavzulari va yo'l belgilari toifalari.
- `questions` — test savollari, rasm havolasi, qiyinlik darajasi, UZ lotin va RU matnlari hamda qoida izohlari.
- `question_options` — har bir savolning javob variantlari va to'g'ri javob belgisi (imtihon paytida server tarafdan himoyalangan).
- `test_attempts` — foydalanuvchi boshlagan test yoki imtihon sessiyalari, rejimi, vaqti va yakuniy holati.
- `attempt_answers` — har bir sessiyada foydalanuvchi tanlagan javoblar va to'g'ri/noto'g'ri natijasi.
- `saved_questions` — foydalanuvchi saqlab qo'ygan savollar ro'yxati.
- `question_reports` — foydalanuvchilar yuborgan xato savol shikoyatlari va ko'rib chiqish holati.
- `exam_settings` — admin sozlaydigan rasmiy imtihon qoidalari (savollar soni, vaqt limiti, o'tish chegarasi).

## 8. Qoidalar

- **Narx va kirish:** V1 to'liq bepul; ro'yxatdan o'tgan foydalanuvchilar uchun barcha test va imtihonlar cheksiz. V2'da Premium obuna (Click/Payme) qo'shish uchun profilda `plan` maydoni qoldiriladi.
- **Mehmon chegarasi:** Ro'yxatdan o'tmagan mehmon faqat 1 ta sinov imtihoni yoki 20 ta savol ishlay oladi; davom ettirish va natijalarni saqlash uchun kirish talab qilinadi.
- **Holatlar zanjiri (test sessiyasi):** `boshlandi -> yakunlandi` (o'tdi / yiqildi) yoki `boshlandi -> tugallanmagan` (chala bekor qilinsa).
- **Chala imtihon qoidasi:** Oxirigacha yetkazilmay bekor qilingan imtihon `tugallanmagan` holatida tarixda qoladi, lekin umumiy muvaffaqiyat foiziga ta'sir qilmaydi.
- **Uzilish qoidasi:** O'rganish rejimida sahifa yopilsa oxirgi holat saqlanib davom etadi; imtihon rejimida vaqt tugaguncha qaytsa davom etadi, vaqt o'tib ketsa avtomatik yakunlanadi.
- **Javob himoyasi:** Imtihon rejimida to'g'ri javob kalitlari test yakunlanmaguncha klientga yuborilmaydi, server tarafdan tekshiriladi.
- **Tillar qoidasi:** UZ lotin va UZ kirill avtomatik transliteratsiya qilinadi; RU tarjimasi alohida saqlanadi.
- **Huquqiy eslatma:** Platformada rasmiy davlat imtihoni emas, o'quv simulyatori ekani ko'rsatiladi.

## 9. Platforma va sharoit

- **Platforma:** Brauzerda ishlaydigan, telefon, planshet va kompyuterga moslashuvchan veb-sayt.
- **Quruvchi:** Egasi o'zi, AI yordamida quradi (boshlang'ich/o'rta texnik daraja).
- **Kutilgan yuklama:** Birinchi yilda sinov bosqichi — yuztagacha faol foydalanuvchi.
- **Byudjet:** Imkon qadar bepul tariflarda (oyiga 0 dollar).
- **Tashqi xizmatlar (v1):** Faqat Google orqali kirish va email parol tiklash.

## 10. Ochiq savollar

- Birinchi 3 oydagi aniq muvaffaqiyat ko'rsatkichi (KPI raqami) — `critic` bosqichi yoki `S6` (ishga tushirish) sprintida aniqlanadi.
- Birinchi 10–50 ta foydalanuvchini jalb qilish kanali — `critic` bosqichi va `S6` sprintida hal qilinadi.
- Ochiq manbalardan brauzer orqali yig'iladigan dastlabki savol va rasmlarning mualliflik/dolzarblik tekshiruvi — `critic` bosqichi va `S2`/`S5` sprintlarida hal qilinadi.

## 11. V1'ga kirmaydiganlar

- 3D vizual o'rganish sahnalari (3D chorrahalar, Three.js animatsiyalari)
- AI Mentor va AI yordamida xato savollarni avtomatik tuzatish
- Reyting (leaderboard), kunlik streak, yutuqlar, medallar va ichki sertifikatlar
- PDF OCR/AI orqali savol importi va AI avtomatik tarjima moderatsiyasi
- Super Admin va Moderator rollari hamda kengaytirilgan audit log
- Offline testlar va PWA o'rnatish
- Pullik Premium obunalar, Click/Payme to'lov integratsiyasi

---

*Avto Akademiya · projectbuilder plugin bilan yaratilgan*
