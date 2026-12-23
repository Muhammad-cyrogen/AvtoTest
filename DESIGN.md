# DESIGN — Avto Akademiya

Bu fayl loyihaning doimiy dizayn tizimi. Har yangi ekran va komponent shu qoidalar
bilan quriladi. O'zgartirish — avval DECISIONS.md'ga sababi bilan yoziladi.

## Taassurot
Birinchi marta haydovchilik guvohnomasiga tayyorlanayotgan nomzod uchun qo'rquvsiz, iliq va Duolingo'dek tushunarli raqamli ustoz muhiti. Har bir harakat, javob natijasi va YHQ qoida izohi bir qarashda aniq ko'rinadi, shu bilan birga davlat imtihoniga xos ishonch va tartib saqlanadi. Kechki mashg'ulotlarda ko'zni asrash uchun **Yorug' va Tungi rejim (Light / Dark mode)** qo'llab-quvvatlanadi.

## Ranglar

### Yorug' tema (asosiy)
| Token | Hex | Vazifasi |
|-------|-----|----------|
| fon | #FAFAF7 | asosiy sahifa foni (iliq oq, ko'zni charchatmaydi) |
| sirt | #FFFFFF | karta, javob varianti va panel foni |
| matn | #182230 | asosiy sarlavha va savol matni |
| matn-ikkinchi | #475467 | yordamchi matn, izoh sarlavhasi, metama'lumot |
| asosiy | #1D4ED8 | asosiy tugma, faol holat, tanlangan javob chegara/urg'usi (hover: #1E40AF) |
| urg'u | #B45309 | YHQ qoida izohi belgisi, ogohlantirish va mehmon limiti (yumshoq fon: #FEF3C7) |
| muvaffaqiyat | #15803D | to'g'ri javob, imtihondan o'tdi (yumshoq fon: #DCFCE7) |
| xato | #B91C1C | noto'g'ri javob, imtihondan yiqildi, forma xatosi (yumshoq fon: #FEE2E2) |
| chegara | #E4E2DA | karta chegarasi, ajratuvchi chiziq, nofaol element ramkasi |

### Tungi tema (Dark mode)
| Token | Hex | Vazifasi |
|-------|-----|----------|
| fon | #11161F | asosiy sahifa foni (chuqur qoramtir-ko'k, ko'zni charchatmaydi) |
| sirt | #1B2330 | karta, javob varianti va panel foni |
| matn | #F3F4F6 | asosiy sarlavha va savol matni |
| matn-ikkinchi | #A6B3C6 | yordamchi matn, izoh sarlavhasi, metama'lumot |
| asosiy | #2563EB | asosiy tugma (oq matn bilan 5.16:1 kontrast; havola/faol matn: #60A5FA) |
| urg'u | #FBBF24 | YHQ qoida izohi sarlavhasi va mehmon limiti (yumshoq fon: #2B2214) |
| muvaffaqiyat | #4ADE80 | to'g'ri javob, imtihondan o'tdi (chegara: #22C55E, yumshoq fon: #132A1E) |
| xato | #F87171 | noto'g'ri javob, yiqildi, xato xabari (chegara: #EF4444, yumshoq fon: #2E1619) |
| chegara | #2D3748 | karta chegarasi, ajratuvchi chiziq, nofaol element ramkasi |

## Shriftlar
- Sarlavha: `Nunito` (700 / 800 vazn — UZ lotin `o'`, `g'` va UZ kirill to'liq qo'llab-quvvatlanadi)
- Matn: `Inter` (400 / 500 / 600 vazn — savol matnlari va qoida izohlarini tez o'qish uchun)
- O'lchamlar zinapoyasi (px): `32 / 24 / 18 / 16 / 14`
  - `32px` (Bold, line-height 1.2) — bosh sahifa va natija ekrani asosiy sarlavhasi
  - `24px` (Bold, line-height 1.25) — ekran sarlavhalari, savol matni (desktop)
  - `18px` (SemiBold, line-height 1.35) — bo'lim va karta sarlavhalari, savol matni (telefon)
  - `16px` (Regular/Medium, line-height 1.5) — javob variantlari, YHQ qoida izohi, asosiy tugma matni
  - `14px` (Regular/Medium, line-height 1.4) — yordamchi yozuvlar, teglar, taymer, pastki eslatma

## O'lchamlar
- Bo'shliq qadami: `4px` tizimi (`4 / 8 / 12 / 16 / 24 / 32`)
- Burchak radiusi: kichik `8px` (nishon, kichik tugma), o'rta `12px` (tugma, input, javob varianti), katta `16px` (karta, izoh bloki, modal); pill `999px` (til tugmalari, holat yorliqlari)
- Soya: juda yengil — kartalar uchun `0 1px 2px rgba(24, 34, 48, 0.05)`, hover yoki aktiv karta uchun `0 4px 12px rgba(24, 34, 48, 0.08)` (asosiy chuqurlik `chegara` va pastki qalin chegara bilan beriladi)
- Platforma: keng ekran (`1280px`, kontent maksimal kengligi `1040px`, test ekrani `760px`) + telefon ko'rinishi (`390px`, yon bo'shliq `16px`)

## Komponentlar
- **Tugma** — balandligi kamida `44px`, radius `12px`, qisqa aniq matn.
  - *Asosiy:* fon `asosiy` (`#1D4ED8`), oq matn, pastda `2px` to'qroq ko'k chiziq (`#1E40AF`) — bosilganda qulay seziladi.
  - *Ikkinchi darajali:* fon `sirt`, `chegara` ramka, `matn` rang.
  - *Holatlar:* oddiy, hover (biroz to'qroq), bosilgan (`translateY(1px)`), o'chirilgan (45% shaffoflik, kursor yo'q), yuklanmoqda (aylanuvchi indikator + "Yuklanmoqda...").
- **Input** — fon `sirt`, balandlik `44px`, radius `12px`, `1.5px` `chegara` ramka.
  - *Holatlar:* oddiy, fokus (`asosiy` ramka + yengil halo), xato (`xato` ramka + pastda `14px` qizil izoh), o'chirilgan (`#F3F2EC` fon).
- **Karta** — fon `sirt`, `1.5px` `chegara` ramka, radius `16px`, ichki bo'shliq `20px` (telefonda `16px`). Test turi kartasi, javob varianti kartasi (oddiy, tanlangan `asosiy` ramka bilan, to'g'ri `muvaffaqiyat`, noto'g'ri `xato`), imtihon standarti mini-bloki (`20 savol · 25 daq · 18/20 o'tish`) va YHQ qoida izohi kartasi (`urg'u` chap chizig'i, lampochka ikonkasi, `#FEF3C7` yorug' / `#2B2214` tungi fon bilan).
- **Savol raqamlari qatori** — test ekranida `1`–`20` raqamlari bitta qatorda (`28px x 28px`, radius `8px`): to'g'ri javob yashil (`muvaffaqiyat`), joriy faol savol ko'k (`asosiy`), hali yechilmaganlari neytral (`chegara` ramka).
- **Progress va taymer satri** — yuqori holat satrida chiziqli progress bar, `3 / 20` hisoblagichi, `22:14` taymeri va oy/quyosh tema tugmasi.
- **Ro'yxat qatori** — mavzular va testlar tarixi uchun: fon `sirt`, `chegara` ramka, chapda nom va qisqa meta (savollar soni / sana), o'ngda foiz yoki holat nishoni (`O'tdi` / `Yiqildi` / `Tugallanmagan`) va o'tish ko'rsatkichi.
- **Sarlavha va navigatsiya** — yuqorida toza `64px` panel (`sirt` fon, pastda `chegara` chiziq): chapda "Avto Akademiya" logotipi, o'ngda 2 alifboli ixcham almashtirgich (`UZ Lat` / `UZ Kir`), yorug'/tungi tema tugmasi (quyosh/oy ikonkasi) va `Kirish` yoki profil tugmasi. Test yechish ekranida chalg'itmaslik uchun yuqori panel o'rnida soddalashtirilgan holat satri (chiqish, progress chizig'i, taymer va ixcham tema tugmasi) turadi.
- **Holatlar** —
  - *Bo'sh ro'yxat:* markazlashtirilgan sokin karta, oddiy chiziqli ikonka, 1 jumla izoh va asosiy "Testni boshlash" tugmasi.
  - *Yuklanmoqda:* karta o'lchamiga mos yumshoq pulsatsiyali skelet bloklar (`#EFECE4`).
  - *Xato:* `#FEE2E2` fon va `#B91C1C` chegarali ogohlantirish qutisi, qisqa tushunarli sabab va "Qayta urinish" tugmasi.

## Ekran qoidalari
- Har ekranda **bitta aniq asosiy amal** (`asosiy` tugma) ajralib turadi; ikkinchi darajali tugmalar unga raqobat qilmaydi.
- Test yechish ekrani markazlashgan va maksimal toza (`760px`): yuqorida progress va taymer, markazda savol + rasm + javob variantlari + (o'rganishda) YHQ qoida izohi, pastda yopishgan boshqaruv tugmalari.
- Telefonda (`390px`) barcha tugma va javob variantlari to'liq kenglikda, kamida `48px` bosish balandligida turadi.
- Bosh sahifa pastida har doim neytral huquqiy eslatma turadi: "Bu rasmiy davlat imtihoni emas — o'quv simulyatori."

## Matn ohangi
- Do'stona, aniq va dalda beruvchi ustoz ohangi; murojaat doimo **siz** shaklida; qisqa, tushunarli jumlalar (rasmiy byurokratik so'zlarsiz).
- Misollar:
  - Asosiy tugma: "Rasmiy imtihonni boshlash", "Testni yakunlash", "Xatolar ustida ishlash"
  - Qoida izohi sarlavhasi: "Nega aynan bu javob to'g'ri?"
  - Bo'sh holat: "Hali xato qilingan savollar yo'q — ajoyib natija!"
  - Xato xabari: "Savollarni yuklab bo'lmadi. Internetni tekshirib, qayta urinib ko'ring."

## Maket
- Vosita: Google Stitch (`StitchMCP`)
- Manzil: https://stitch.google.com/projects/10746341236053542700 (6 ta desktop yorug' + 2 ta mobil yorug' + 2 ta desktop tungi ekran va dizayn tizimi kartasi)

---

*Avto Akademiya · projectbuilder plugin bilan yaratilgan*
