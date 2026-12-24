# SPRINT 4 — chuqurlik

**Maqsad:** Rasmiy va erkin imtihon simulyatorini server-side javob himoyasi, vaqt chegarasi, uzilishdan davom ettirish va xatolar ustida ishlash qoidalari bilan to'liq ishlatish.

**Savol:** Haqiqiy hayotda chidaydimi?

## Tasklar

- [x] Supabase PostgreSQL RPC funksiyalarini yozish: imtihon paytida savollarni `is_correct` maydonisiz qaytarish, javobni serverda tekshirish va faqat test yakunlanganda natija hamda izohlarni ochish
- [x] Rasmiy imtihon simulyatorini qurish (`exam_settings` jadvalidagi savol soni, vaqt limiti va o'tish chegarasi asosida vaqt hisoblagichi bilan)
- [x] Erkin imtihon rejimini qurish: foydalanuvchi savollar soni, vaqt, kategoriya va qiyinlik darajasini o'zi tanlab test boshlaydi
- [x] Holatlar zanjiri va uzilish qoidasini amalga oshirish: o'rganishda oxirgi holatdan davom etish; imtihonda vaqt tugaguncha qaytsa davom etish, vaqt o'tsa yakunlash; chala bekor qilinsa `tugallanmagan` deb yozish (umumiy foizga ta'sir qilmasin)
- [x] "Xatolar ustida ishlash" oqimini va savol tagidagi "Xato haqida xabar berish" (`question_reports`) formasini qo'shish
- [x] Chegaraviy holatlarni tekshirish: bo'sh kategoriya, xato savollar yo'qligi, tarmoq uzilishi va vaqt nolga tushishi

## Qabul mezoni

- Brauzer Network oynasida imtihon davomida kelgan so'rovlarda to'g'ri javob kaliti ko'rinmaydi
- Imtihon vaqti tugaganda test avtomatik yakunlanadi; chala chiqib ketilganda tarixda `tugallanmagan` ko'rinadi va umumiy muvaffaqiyat foizi o'zgarmaydi
- Foydalanuvchi "Xatolar ustida ishlash" bo'limida aynan oldin xato qilgan savollarini qayta yecha oladi va savoldagi xato haqida shikoyat yubora oladi

## Hisobot

- 2026-12-24: S4 yakunlandi — server-side imtihon RPC va `is_correct` himoyasi, rasmiy/erkin simulyator, taymer, uzilishdan davom ettirish, xatolar ustida ishlash va shikoyat modali qo'shildi (supabase/migrations/004_sprint4_chuqurlik.sql, src/services/quizService.ts, src/pages/QuizPage.tsx, src/components/QuestionReportModal.tsx)

## Handoff

Keyingi: SPRINT 5 — admin (`sprints/SPRINT-5-admin.md`) — himoyalangan admin panel skeleti va savollar/kategoriyalar CRUD sahifasini qurish.
Keyin: Excel/CSV ommaviy import (tekshiruv bilan), `question_reports` shikoyatlarini hal qilish va `exam_settings` boshqaruvini ulash.
Oxirida: admin panelda umumiy statistika kartalarini qo'shish va S4 simulyatori yangi sozlamalar bilan ishlashini tekshirish.

---

*Avto Akademiya · projectbuilder plugin bilan yaratilgan*
