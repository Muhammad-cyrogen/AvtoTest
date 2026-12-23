# SPRINT 4 — chuqurlik

**Maqsad:** Rasmiy va erkin imtihon simulyatorini server-side javob himoyasi, vaqt chegarasi, uzilishdan davom ettirish va xatolar ustida ishlash qoidalari bilan to'liq ishlatish.

**Savol:** Haqiqiy hayotda chidaydimi?

## Tasklar

- [ ] Supabase PostgreSQL RPC funksiyalarini yozish: imtihon paytida savollarni `is_correct` maydonisiz qaytarish, javobni serverda tekshirish va faqat test yakunlanganda natija hamda izohlarni ochish
- [ ] Rasmiy imtihon simulyatorini qurish (`exam_settings` jadvalidagi savol soni, vaqt limiti va o'tish chegarasi asosida vaqt hisoblagichi bilan)
- [ ] Erkin imtihon rejimini qurish: foydalanuvchi savollar soni, vaqt, kategoriya va qiyinlik darajasini o'zi tanlab test boshlaydi
- [ ] Holatlar zanjiri va uzilish qoidasini amalga oshirish: o'rganishda oxirgi holatdan davom etish; imtihonda vaqt tugaguncha qaytsa davom etish, vaqt o'tsa yakunlash; chala bekor qilinsa `tugallanmagan` deb yozish (umumiy foizga ta'sir qilmasin)
- [ ] "Xatolar ustida ishlash" oqimini va savol tagidagi "Xato haqida xabar berish" (`question_reports`) formasini qo'shish
- [ ] Chegaraviy holatlarni tekshirish: bo'sh kategoriya, xato savollar yo'qligi, tarmoq uzilishi va vaqt nolga tushishi

## Qabul mezoni

- Brauzer Network oynasida imtihon davomida kelgan so'rovlarda to'g'ri javob kaliti ko'rinmaydi
- Imtihon vaqti tugaganda test avtomatik yakunlanadi; chala chiqib ketilganda tarixda `tugallanmagan` ko'rinadi va umumiy muvaffaqiyat foizi o'zgarmaydi
- Foydalanuvchi "Xatolar ustida ishlash" bo'limida aynan oldin xato qilgan savollarini qayta yecha oladi va savoldagi xato haqida shikoyat yubora oladi

## Hisobot

<!-- reporter to'ldiradi -->

## Handoff

<!-- reporter to'ldiradi -->

---

*Avto Akademiya · projectbuilder plugin bilan yaratilgan*
