# SPRINT 5 — admin

**Maqsad:** Admin kod yozmasdan savollar bazasini to'ldira, Excel/CSV orqali import qila, rasmiy imtihon limitlarini sozlay va foydalanuvchi shikoyatlarini tuzata olsin.

**Savol:** Boshqarib bo'ladimi?

## Tasklar

- [ ] Admin panel skeleti va himoyalangan navigatsiyani qurish (savollar, kategoriyalar, import, shikoyatlar, imtihon sozlamalari, umumiy statistika)
- [ ] Savollar va kategoriyalar CRUD sahifasini qurish: qo'lda savol qo'shish/tahrirlash/o'chirish, UZ lotin va RU matnlari, rasm yuklash (Supabase Storage), javob variantlari va YHQ izohi
- [ ] Excel/CSV ommaviy import sahifasini qurish: faylni o'qish, importdan oldin tekshirish (bo'sh maydon, takroriy savol) va tasdiqlangach bazaga yozish
- [ ] Foydalanuvchi shikoyatlari (`question_reports`) ro'yxatini qurish: shikoyatni ochish, bog'langan savolni darhol tahrirlash va shikoyat holatini "hal qilindi"ga o'tkazish
- [ ] Rasmiy imtihon sozlamalari (`exam_settings`) sahifasi va qisqa real statistika kartalarini (jami savollar, foydalanuvchilar, bugungi testlar, ochiq shikoyatlar) qo'shish

## Qabul mezoni

- Admin paneldan yangi savol rasm va izohi bilan qo'shilganda darhol test ro'yxatida chiqadi
- Namunaviy CSV/Excel fayl yuklanganda xato qatorlar ko'rsatiladi, to'g'ri qatorlar bazaga bir urinishda qo'shiladi
- Admin `exam_settings`da vaqtni yoki savollar sonini o'zgartirganda rasmiy imtihon simulyatori yangi qoida bilan ishlaydi

## Hisobot

<!-- reporter to'ldiradi -->

## Handoff

<!-- reporter to'ldiradi -->

---

*Avto Akademiya · projectbuilder plugin bilan yaratilgan*
