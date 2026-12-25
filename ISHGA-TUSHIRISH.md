# ISHGA TUSHIRISH — Avto Akademiya

Bu qo'llanma loyihani Vercel'ga chiqarish, Supabase Auth'ni production URL bilan sozlash,
zaxira nusxa olish va sinov foydalanuvchilari fikrini kuzatish tartibini tushuntiradi.

## 1. Vercel'ga deploy (GitHub orqali)

1. Barcha o'zgarishlarni GitHub'ga yuboring: `git push origin main`
   (repo: `https://github.com/Muhammad-cyrogen/AvtoTest`).
2. https://vercel.com/new sahifasiga GitHub hisobingiz bilan kiring va `AvtoTest` reposini **Import** qiling.
3. Sozlamalar (Vercel o'zi aniqlaydi, faqat tekshiring):
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. **Environment Variables** bo'limiga faqat ikkita kalit qo'shing:
   - `VITE_SUPABASE_URL` = `https://bxonivpebmznnhavhehs.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `.env` dagi anon (publishable) kalit
   > `SUPABASE_SERVICE_ROLE_KEY`ni Vercel'ga **hech qachon** qo'shmang.
5. **Deploy** tugmasini bosing. Tayyor bo'lgach production havola beriladi
   (masalan `https://avtotest.vercel.app`). Keyingi har bir `git push` avtomatik deploy qilinadi.

`vercel.json` SPA yo'llari (`/auth`, `/profile`, `/admin`, `/categories`) to'g'ridan-to'g'ri ochilishini
va xavfsizlik sarlavhalarini ta'minlaydi.

## 2. Supabase Auth — production URL

Supabase Dashboard → **Authentication → URL Configuration**:

- **Site URL**: `https://<sizning-domeningiz>.vercel.app`
- **Redirect URLs** (har birini qo'shing):
  - `https://<sizning-domeningiz>.vercel.app/**`
  - `http://localhost:5173/**` (lokal ishlab chiqish uchun)

Bu email tasdiqlash, parolni tiklash (`/auth`) va Google'dan qaytish havolalari to'g'ri ishlashi uchun shart.

## 3. Google orqali kirish

1. Google Cloud Console → **APIs & Services → Credentials** → OAuth 2.0 Client ID (Web application).
2. **Authorized JavaScript origins**: `https://<sizning-domeningiz>.vercel.app`
3. **Authorized redirect URIs**: `https://bxonivpebmznnhavhehs.supabase.co/auth/v1/callback`
4. Client ID va Secret'ni Supabase → **Authentication → Providers → Google** ga kiriting va yoqing.
5. OAuth consent screen'ni **In production** holatiga o'tkazing (aks holda faqat test foydalanuvchilar kira oladi).

## 4. Production sinov ro'yxati

Telefon va kompyuterda production havolada quyidagini bajaring:

- [ ] Bosh sahifa ochiladi, "60 ta YHQ savoli" ko'rinadi, pastda o'quv simulyatori eslatmasi bor
- [ ] Mehmon sifatida 1 ta o'rganish testini yechish, izoh chiqishi
- [ ] Email bilan ro'yxatdan o'tish → tasdiqlash xati → kirish
- [ ] Google orqali kirish
- [ ] To'liq rasmiy imtihonni (20 savol) yakunlash → natija va xatolar tahlili
- [ ] "Xatolar ustida ishlash" va Shaxsiy kabinet → Tarix'da natija saqlangan
- [ ] Admin hisob bilan `/admin` ochiladi, oddiy hisob bilan ochilmaydi
- [ ] Pastdagi "Fikr va taklif yuborish" orqali fikr yuborish

Admin huquqini berish (SQL Editor'da, bir marta):

```sql
update public.profiles set role = 'admin' where email = 'admin@gmail.com';
```

## 5. Zaxira nusxa (backup)

Supabase bepul tarifida avtomatik kunlik backup'ni yuklab olish imkoni cheklangan, shuning uchun
haftasiga kamida bir marta (va katta import'dan oldin) lokal eksport oling:

1. `.env` ga `SUPABASE_SERVICE_ROLE_KEY=...` qo'shing (faqat lokal kompyuterda).
2. `npm run backup` — barcha jadvallar `backups/<sana>/` papkasiga JSON qilib saqlanadi.
3. `backups/` papkasi git'ga kirmaydi (shaxsiy ma'lumotlar bor). Nusxani shaxsiy bulut
   (Google Drive) ga ham ko'chirib qo'ying.

Sxema esa `supabase/migrations/` dagi `001`–`008` fayllarida to'liq saqlanadi.

## 6. Fikr yig'ish kanali

- Har sahifa pastidagi **"Fikr va taklif yuborish"** tugmasi `public.feedback` jadvaliga yozadi
  (mehmon ham yubora oladi, soatiga 5 tagacha).
- Ko'rish: Supabase Dashboard → **Table Editor → feedback** (yoki SQL:
  `select * from public.feedback order by created_at desc;`).
- Savoldagi aniq xatolar esa Admin panel → **Shikoyatlar** bo'limiga tushadi.
