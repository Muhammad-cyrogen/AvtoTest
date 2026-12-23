# SPRINT 2 — xotira

**Maqsad:** Ma'lumot modelini PRD'dagi to'liq tarkibga kengaytirish, savol rasmlarini Supabase Storage'ga ulash, 3 til va barcha v1 test turlarini ishga tushirish.

**Savol:** Eslab qoladimi?

## Tasklar

- [x] Supabase migratsiyasi orqali qolgan jadvallarni (`categories`, `attempt_answers`, `saved_questions`, `question_reports`, `exam_settings`, `profiles`) qo'shish (S1'dagi mavjud savol va urinishlar saqlanib qolsin)
- [x] Supabase Storage bucket yaratish va rasmli savollar uchun rasm yuklash/ko'rsatishni ulash
- [x] UZ lotin <-> UZ kirill avtomatik transliteratsiya modulini yozish va RU tarjima bilan 3 tilli almashtirgichni (UZ lotin / UZ kirill / RU) barcha sahifalarga ulash
- [x] Test kategoriyalari va filtr sahifasini qurish: mavzular bo'yicha, aralash/tasodifiy, yo'l belgilari, rasmli savollar, xato qilinganlar va saqlangan savollar
- [x] Test ekranida "Savolni saqlash" tugmasini va o'rganish rejimida har javobdan keyin darhol YHQ izohini ko'rsatishni qo'shish

## Qabul mezoni

- Tilni UZ lotin, UZ kirill va RU o'rtasida almashtirganda interfeys va savollar darhol tanlangan tilda ko'rinadi
- Test kategoriyalari sahifasida mavzu, yo'l belgilari va rasmli savollar bo'yicha filtrlash ishlaydi, rasmlar Supabase Storage'dan yuklanadi
- Saqlangan savol `saved_questions` jadvaliga yoziladi va "Saqlangan savollar" testida qayta chiqadi

## Hisobot

- 2026-12-23: S2 yakunlandi — 6 ta yangi jadval va 16 savol migratsiyasi, `question-images` Storage (9 SVG), UZ lotin/kirill transliteratsiya, 6 ta filtr, savol saqlash va o'rganish izohi ulandi (supabase/migrations/002_sprint2_xotira.sql, src/lib/transliterate.ts, src/services/, src/pages/)

## Handoff

Keyingi: SPRINT 3 — auth (`sprints/SPRINT-3-auth.md`) — Email+parol va Google OAuth kirish sahifalari hamda `profiles` avtomatik yaratish triggerini ulash.
Keyin: mehmon limiti (1 imtihon / 20 savol), barcha jadvallarda `auth.uid()` asosida RLS qat'iylashtirish va shaxsiy kabinet sahifasini qurish.
Eslatma: S2'da vaqtincha `client_id` bilan yozilgan `test_attempts`, `attempt_answers` va `saved_questions` yozuvlarini S3 auth bilan `user_id` ga bog'lash kerak.

---

*Avto Akademiya · projectbuilder plugin bilan yaratilgan*
