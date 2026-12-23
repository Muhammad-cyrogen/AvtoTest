# SPRINT 2 — xotira

**Maqsad:** Ma'lumot modelini PRD'dagi to'liq tarkibga kengaytirish, savol rasmlarini Supabase Storage'ga ulash, 3 til va barcha v1 test turlarini ishga tushirish.

**Savol:** Eslab qoladimi?

## Tasklar

- [ ] Supabase migratsiyasi orqali qolgan jadvallarni (`categories`, `attempt_answers`, `saved_questions`, `question_reports`, `exam_settings`, `profiles`) qo'shish (S1'dagi mavjud savol va urinishlar saqlanib qolsin)
- [ ] Supabase Storage bucket yaratish va rasmli savollar uchun rasm yuklash/ko'rsatishni ulash
- [ ] UZ lotin <-> UZ kirill avtomatik transliteratsiya modulini yozish va RU tarjima bilan 3 tilli almashtirgichni (UZ lotin / UZ kirill / RU) barcha sahifalarga ulash
- [ ] Test kategoriyalari va filtr sahifasini qurish: mavzular bo'yicha, aralash/tasodifiy, yo'l belgilari, rasmli savollar, xato qilinganlar va saqlangan savollar
- [ ] Test ekranida "Savolni saqlash" tugmasini va o'rganish rejimida har javobdan keyin darhol YHQ izohini ko'rsatishni qo'shish

## Qabul mezoni

- Tilni UZ lotin, UZ kirill va RU o'rtasida almashtirganda interfeys va savollar darhol tanlangan tilda ko'rinadi
- Test kategoriyalari sahifasida mavzu, yo'l belgilari va rasmli savollar bo'yicha filtrlash ishlaydi, rasmlar Supabase Storage'dan yuklanadi
- Saqlangan savol `saved_questions` jadvaliga yoziladi va "Saqlangan savollar" testida qayta chiqadi

## Hisobot

<!-- reporter to'ldiradi -->

## Handoff

<!-- reporter to'ldiradi -->

---

*Avto Akademiya · projectbuilder plugin bilan yaratilgan*
