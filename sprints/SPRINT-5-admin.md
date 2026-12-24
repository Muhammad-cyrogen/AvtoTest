# SPRINT 5 — admin

**Maqsad:** Admin kod yozmasdan savollar bazasini to'ldira, Excel/CSV orqali import qila, rasmiy imtihon limitlarini sozlay va foydalanuvchi shikoyatlarini tuzata olsin.

**Savol:** Boshqarib bo'ladimi?

## Tasklar

- [x] Admin panel skeleti va himoyalangan navigatsiyani qurish (savollar, kategoriyalar, import, shikoyatlar, imtihon sozlamalari, umumiy statistika)
- [x] Savollar va kategoriyalar CRUD sahifasini qurish: qo'lda savol qo'shish/tahrirlash/o'chirish, UZ lotin va RU matnlari, rasm yuklash (Supabase Storage), javob variantlari va YHQ izohi
- [x] Excel/CSV ommaviy import sahifasini qurish: faylni o'qish, importdan oldin tekshirish (bo'sh maydon, takroriy savol) va tasdiqlangach bazaga yozish
- [x] Foydalanuvchi shikoyatlari (`question_reports`) ro'yxatini qurish: shikoyatni ochish, bog'langan savolni darhol tahrirlash va shikoyat holatini "hal qilindi"ga o'tkazish
- [x] Rasmiy imtihon sozlamalari (`exam_settings`) sahifasi va qisqa real statistika kartalarini (jami savollar, foydalanuvchilar, bugungi testlar, ochiq shikoyatlar) qo'shish

## Qabul mezoni

- Admin paneldan yangi savol rasm va izohi bilan qo'shilganda darhol test ro'yxatida chiqadi
- Namunaviy CSV/Excel fayl yuklanganda xato qatorlar ko'rsatiladi, to'g'ri qatorlar bazaga bir urinishda qo'shiladi
- Admin `exam_settings`da vaqtni yoki savollar sonini o'zgartirganda rasmiy imtihon simulyatori yangi qoida bilan ishlaydi

## Hisobot

- 2026-12-24: S5 yakunlandi — admin paneli, 8 ta admin RPC, savol/kategoriya CRUD, Excel/CSV import, shikoyatlar va imtihon sozlamalari ulandi (supabase/migrations/005_sprint5_admin.sql, src/pages/AdminPage.tsx, src/components/admin/, src/lib/importParser.ts)

## Handoff

Keyingi: SPRINT 6 — ishga-tushirish (`sprints/SPRINT-6-ishga-tushirish.md`) — dastlabki YHQ savollar bazasini yuklash, barcha ekranlarda moslashuv va o'quv simulyatori eslatmasini tekshirish.
Keyin: env kalitlar, Google OAuth production URL, RLS va javob kalitlari himoyasini yakuniy tekshirib Vercel'ga deploy qilish.
Oxirida: zaxira nusxa tartibini sozlash, sinov foydalanuvchilari fikr kanalini ochish va `DECISIONS.md`dagi ochiq savollarni yopish.

---

*Avto Akademiya · projectbuilder plugin bilan yaratilgan*
