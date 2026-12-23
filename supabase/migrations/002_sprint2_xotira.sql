-- SPRINT 2 — xotira: to'liq ma'lumot modeli, Storage bucket va kengaytirilgan YHQ savollari
-- Avto Akademiya · O'zbekiston YHQ o'quv simulyatori
-- Eslatma: S1'dagi mavjud questions, question_options va test_attempts yozuvlari saqlanib qoladi.

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. YANGI JADVALLAR
-- ============================================================================

-- 1.1 Foydalanuvchi profillari (S3 Auth uchun tayyor, kelajak v2 uchun plan maydoni bilan)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  preferred_lang text not null default 'uz_lat' check (preferred_lang in ('uz_lat', 'uz_kir', 'ru')),
  plan text not null default 'free' check (plan in ('free', 'premium')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 1.2 Test mavzulari va yo'l belgilari toifalari
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  kind text not null default 'topic' check (kind in ('topic', 'road_sign')),
  title text not null,
  title_ru text,
  description text not null default '',
  icon_key text not null default 'book',
  order_index integer not null default 0,
  created_at timestamptz not null default now()
);

-- 1.3 Rasmiy imtihon sozlamalari (bitta global yozuv, S5 admin panelda boshqariladi)
create table if not exists public.exam_settings (
  id integer primary key default 1 check (id = 1),
  question_count integer not null default 20 check (question_count between 1 and 100),
  time_limit_minutes integer not null default 25 check (time_limit_minutes between 1 and 180),
  pass_threshold integer not null default 18 check (pass_threshold >= 1),
  guest_question_limit integer not null default 20 check (guest_question_limit >= 1),
  guest_exam_limit integer not null default 1 check (guest_exam_limit >= 0),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 2. S1 JADVALLARINI KENGAYTIRISH (mavjud qatorlarni buzmasdan)
-- ============================================================================

alter table public.questions
  add column if not exists category_id uuid references public.categories(id) on delete set null,
  add column if not exists image_url text,
  add column if not exists is_road_sign boolean not null default false,
  add column if not exists difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  add column if not exists question_text_ru text,
  add column if not exists explanation_text_ru text,
  add column if not exists updated_at timestamptz not null default now();

alter table public.question_options
  add column if not exists option_text_ru text;

alter table public.test_attempts
  add column if not exists user_id uuid references public.profiles(id) on delete set null,
  add column if not exists client_id text,
  add column if not exists filter_type text not null default 'mixed',
  add column if not exists category_id uuid references public.categories(id) on delete set null,
  add column if not exists duration_seconds integer,
  add column if not exists passed boolean,
  add column if not exists completed_at timestamptz;

-- ============================================================================
-- 3. BOG'LANGAN JADVALLAR (javoblar, saqlanganlar, shikoyatlar)
-- ============================================================================

-- 3.1 Har bir urinishdagi alohida javoblar ("Xato qilinganlar" va statistika uchun)
create table if not exists public.attempt_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.test_attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  selected_option_id uuid references public.question_options(id) on delete set null,
  is_correct boolean not null default false,
  user_id uuid references public.profiles(id) on delete set null,
  client_id text,
  answered_at timestamptz not null default now(),
  unique (attempt_id, question_id)
);

-- 3.2 Saqlangan savollar
create table if not exists public.saved_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  client_id text not null,
  question_id uuid not null references public.questions(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (client_id, question_id)
);

-- 3.3 Xato savollar haqida foydalanuvchi shikoyatlari
create table if not exists public.question_reports (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  client_id text,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'reviewed', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- ============================================================================
-- 4. INDEKSLAR
-- ============================================================================

create index if not exists idx_questions_category_id on public.questions (category_id);
create index if not exists idx_questions_is_road_sign on public.questions (is_road_sign);
create index if not exists idx_attempt_answers_client_wrong on public.attempt_answers (client_id, is_correct, answered_at desc);
create index if not exists idx_attempt_answers_question_id on public.attempt_answers (question_id);
create index if not exists idx_saved_questions_client_id on public.saved_questions (client_id, created_at desc);
create index if not exists idx_question_reports_status on public.question_reports (status, created_at desc);

-- ============================================================================
-- 5. RLS QOIDALARI (S2 darajasi; S3 auth va S5 admin rollari bilan qat'iylashtiriladi)
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.exam_settings enable row level security;
alter table public.attempt_answers enable row level security;
alter table public.saved_questions enable row level security;
alter table public.question_reports enable row level security;

-- profiles: faqat o'z profilini o'qish/yangilash (S3 auth ulanganda ishlaydi)
drop policy if exists "S2: foydalanuvchi o'z profilini o'qiydi" on public.profiles;
create policy "S2: foydalanuvchi o'z profilini o'qiydi"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "S2: foydalanuvchi o'z profilini yangilaydi" on public.profiles;
create policy "S2: foydalanuvchi o'z profilini yangilaydi"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- categories: hamma o'qiy oladi
drop policy if exists "S2: kategoriyalarni hamma o'qiy oladi" on public.categories;
create policy "S2: kategoriyalarni hamma o'qiy oladi"
  on public.categories for select
  using (true);

-- exam_settings: hamma o'qiy oladi
drop policy if exists "S2: imtihon sozlamalarini hamma o'qiy oladi" on public.exam_settings;
create policy "S2: imtihon sozlamalarini hamma o'qiy oladi"
  on public.exam_settings for select
  using (true);

-- attempt_answers: S2'da anon/authenticated client_id asosida yozish va o'qish
drop policy if exists "S2: urinish javoblarini o'qish" on public.attempt_answers;
create policy "S2: urinish javoblarini o'qish"
  on public.attempt_answers for select
  using (true);

drop policy if exists "S2: urinish javobini yozish" on public.attempt_answers;
create policy "S2: urinish javobini yozish"
  on public.attempt_answers for insert
  with check (true);

drop policy if exists "S2: urinish javobini yangilash" on public.attempt_answers;
create policy "S2: urinish javobini yangilash"
  on public.attempt_answers for update
  using (true)
  with check (true);

-- saved_questions: S2'da saqlash, o'qish va o'chirish (S3'da auth.uid() ga bog'lanadi)
drop policy if exists "S2: saqlangan savollarni o'qish" on public.saved_questions;
create policy "S2: saqlangan savollarni o'qish"
  on public.saved_questions for select
  using (true);

drop policy if exists "S2: savolni saqlash" on public.saved_questions;
create policy "S2: savolni saqlash"
  on public.saved_questions for insert
  with check (true);

drop policy if exists "S2: saqlangan savolni yangilash" on public.saved_questions;
create policy "S2: saqlangan savolni yangilash"
  on public.saved_questions for update
  using (true)
  with check (true);

drop policy if exists "S2: saqlangan savolni o'chirish" on public.saved_questions;
create policy "S2: saqlangan savolni o'chirish"
  on public.saved_questions for delete
  using (true);

-- question_reports: shikoyat yuborish
drop policy if exists "S2: shikoyat yuborish" on public.question_reports;
create policy "S2: shikoyat yuborish"
  on public.question_reports for insert
  with check (true);

drop policy if exists "S2: shikoyatlarni o'qish" on public.question_reports;
create policy "S2: shikoyatlarni o'qish"
  on public.question_reports for select
  using (true);

-- ============================================================================
-- 6. SUPABASE STORAGE BUCKET (rasmli savollar uchun)
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'question-images',
  'question-images',
  true,
  5242880,
  array['image/svg+xml', 'image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update set
  public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "S2: savol rasmlarini hamma ko'ra oladi" on storage.objects;
create policy "S2: savol rasmlarini hamma ko'ra oladi"
  on storage.objects for select
  using (bucket_id = 'question-images');

-- Eslatma: S5 (admin panel) da quyidagi insert/update qoidalari faqat admin roliga cheklanadi
drop policy if exists "S2: savol rasmini yuklash" on storage.objects;
create policy "S2: savol rasmini yuklash"
  on storage.objects for insert
  with check (bucket_id = 'question-images');

drop policy if exists "S2: savol rasmini yangilash" on storage.objects;
create policy "S2: savol rasmini yangilash"
  on storage.objects for update
  using (bucket_id = 'question-images')
  with check (bucket_id = 'question-images');

-- ============================================================================
-- 7. SEED MA'LUMOTLAR (idempotent — qayta ishga tushirish xavfsiz)
-- ============================================================================

-- 7.1 Rasmiy imtihon standarti
insert into public.exam_settings (id, question_count, time_limit_minutes, pass_threshold, guest_question_limit, guest_exam_limit)
values (1, 20, 25, 18, 20, 1)
on conflict (id) do nothing;

-- 7.2 Mavzular va yo'l belgilari toifalari
insert into public.categories (id, slug, kind, title, description, icon_key, order_index)
values
  (
    '22222222-2222-4222-8222-222222222201',
    'chorrahalar',
    'topic',
    'Chorrahalardan o''tish qoidalari',
    'Teng ahamiyatli, tartibga solingan va aylanma harakat chorrahalarida ustuvorlik.',
    'git-fork',
    1
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    'tezlik',
    'topic',
    'Tezlik cheklovlari',
    'Aholi punktlari, turar joy dahalari va shahar tashqarisida ruxsat etilgan tezlik.',
    'gauge',
    2
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    'toxtash',
    'topic',
    'To''xtash va to''xtab turish',
    'Piyodalar o''tish joyi, chorraha va temir yo''l kesishmalari yaqinida to''xtash tartibi.',
    'circle-parking-off',
    3
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    'svetofor',
    'topic',
    'Svetofor va tartibga soluvchi',
    'Svetofor chiroqlari hamda YPX xodimining qo''l ishoralari ma''nosi.',
    'traffic-cone',
    4
  ),
  (
    '22222222-2222-4222-8222-222222222205',
    'quvib-otish',
    'topic',
    'Quvib o''tish va manyovrlar',
    'Xavfsiz quvib o''tish, burilish chiroqlaridan foydalanish va cheklovlar.',
    'arrow-left-right',
    5
  ),
  (
    '22222222-2222-4222-8222-222222222206',
    'belgilar-imtiyoz',
    'road_sign',
    'Imtiyoz belgilari',
    'STOP, Yo''l bering va asosiy yo''l ustuvorligini belgilovchi yo''l belgilari.',
    'octagon-alert',
    6
  ),
  (
    '22222222-2222-4222-8222-222222222207',
    'belgilar-taqiqlovchi',
    'road_sign',
    'Taqiqlovchi belgilar',
    'Harakat tezligi, quvib o''tish va kirishni cheklovchi qizil hoshiyali belgilar.',
    'ban',
    7
  ),
  (
    '22222222-2222-4222-8222-222222222208',
    'belgilar-ogohlantiruvchi',
    'road_sign',
    'Ogohlantiruvchi va buyuruvchi belgilar',
    'Oldindagi xavf haqida ogohlantiruvchi hamda harakat yo''nalishini buyuruvchi belgilar.',
    'triangle-alert',
    8
  )
on conflict (slug) do update set
  kind = excluded.kind,
  title = excluded.title,
  description = excluded.description,
  icon_key = excluded.icon_key,
  order_index = excluded.order_index;

-- 7.3 S1'dagi 4 ta mavjud savolni kategoriyalar va Storage rasmi bilan boyitish
update public.questions
set
  category_id = '22222222-2222-4222-8222-222222222201',
  image_url = 'equal-crossroads.svg',
  is_road_sign = false,
  difficulty = 'easy'
where id = '11111111-1111-4111-8111-111111111101';

update public.questions
set
  category_id = '22222222-2222-4222-8222-222222222202',
  is_road_sign = false,
  difficulty = 'easy'
where id = '11111111-1111-4111-8111-111111111102';

update public.questions
set
  category_id = '22222222-2222-4222-8222-222222222203',
  is_road_sign = false,
  difficulty = 'medium'
where id = '11111111-1111-4111-8111-111111111103';

update public.questions
set
  category_id = '22222222-2222-4222-8222-222222222204',
  is_road_sign = false,
  difficulty = 'easy'
where id = '11111111-1111-4111-8111-111111111104';

-- 7.4 Qo'shimcha 12 ta mualliflik-xolis O'zbekiston YHQ savoli (jami 16 ta savol)
insert into public.questions (
  id,
  order_index,
  category_id,
  topic_title,
  question_text,
  explanation_text,
  rule_reference,
  illustration_key,
  image_url,
  is_road_sign,
  difficulty
)
values
  (
    '11111111-1111-4111-8111-111111111105',
    5,
    '22222222-2222-4222-8222-222222222201',
    'Chorrahalardan o''tish qoidalari',
    'Aylanma harakatlanish tashkil etilgan chorrahaga (4.3 belgisi bor) kirayotgan haydovchi kimga yo''l berishi shart?',
    'O''zbekiston Yo''l harakati qoidalariga muvofiq, aylanma harakatlanish tashkil etilgan chorrahada aylanada harakatlanayotgan transport vositalari ustunlikka ega. Shuning uchun chorrahaga kirib kelayotgan haydovchi aylana bo''ylab ketayotgan transport vositalariga yo''l berishi shart.',
    'O''zbekiston YHQ, aylanma harakat chorrahalaridan o''tish qoidasi',
    null,
    'roundabout-yield.svg',
    false,
    'medium'
  ),
  (
    '11111111-1111-4111-8111-111111111106',
    6,
    '22222222-2222-4222-8222-222222222202',
    'Tezlik cheklovlari',
    'Turar joy dahalarida (ko''p qavatli uylar hovlilarida) transport vositalarining ruxsat etilgan eng yuqori harakatlanish tezligi qancha?',
    'Turar joy dahalari va hovli hududlarida piyodalar, ayniqsa bolalar to''satdan yo''lga chiqib qolishi xavfi yuqori. Shu sababli O''zbekiston YHQga ko''ra bunday hududlarda eng yuqori tezlik soatiga 20 km bilan cheklangan.',
    'O''zbekiston YHQ, harakatlanish tezligi va turar joy dahalari bo''limi',
    null,
    null,
    false,
    'easy'
  ),
  (
    '11111111-1111-4111-8111-111111111107',
    7,
    '22222222-2222-4222-8222-222222222203',
    'To''xtash va to''xtab turish',
    'Temir yo''l kesishmalaridan kamida necha metr masofada transport vositasini to''xtab turish (parkovka qilish) taqiqlanadi?',
    'Temir yo''l kesishmalariga 50 metrdan yaqin masofada transport vositalarining to''xtab turishi taqiqlanadi. Bu boshqa haydovchilarning poyezd va svetofor ishoralarini ko''rishiga xalaqit bermaslik uchun zarur.',
    'O''zbekiston YHQ, to''xtash va to''xtab turish qoidalari',
    null,
    null,
    false,
    'medium'
  ),
  (
    '11111111-1111-4111-8111-111111111108',
    8,
    '22222222-2222-4222-8222-222222222204',
    'Svetofor va tartibga soluvchi',
    'Chorrahadagi tartibga soluvchi (YPX xodimi) o''ng qo''lini yuqoriga ko''targan ishora haydovchilarga nimani bildiradi?',
    'Tartibga soluvchining qo''li yuqoriga ko''tarilgan holati barcha yo''nalishlardagi transport vositalari va piyodalar harakatini taqiqlaydi. Faqat ishora berilgan paytda chorraha ichida bo''lgan haydovchilar harakatni tugallab chiqib ketishi mumkin.',
    'O''zbekiston YHQ, tartibga soluvchining ishoralari bo''limi',
    null,
    'regulator-raised-hand.svg',
    false,
    'medium'
  ),
  (
    '11111111-1111-4111-8111-111111111109',
    9,
    '22222222-2222-4222-8222-222222222205',
    'Quvib o''tish va manyovrlar',
    'Quyidagi qaysi yo''l qismida oldindagi transport vositasini quvib o''tish qat''iyan taqiqlanadi?',
    'Piyodalar o''tish joylarida, ko''prik va yo''l o''tkazgichlarda hamda ko''rinish cheklangan keskin burilishlarda qarama-qarshi bo''lakka chiqib quvib o''tish yuqori xavf tug''diradi va YHQ tomonidan taqiqlanadi.',
    'O''zbekiston YHQ, quvib o''tish qoidalari',
    null,
    null,
    false,
    'medium'
  ),
  (
    '11111111-1111-4111-8111-111111111110',
    10,
    '22222222-2222-4222-8222-222222222205',
    'Quvib o''tish va manyovrlar',
    'Haydovchi burilish yoki qatorni almashtirishdan oldin burilish ko''rsatkich (povorotnik) chirog''ini qachon yoqishi va o''chirishi kerak?',
    'Burilish chirog''i manyovrni boshlashdan oldindan yoqilishi, manyovr tugashi bilan esa darhol o''chirilishi lozim. Bunda ishora boshqa yo''l harakati qatnashchilarini chalg''itmasligi kerak va u haydovchiga ustunlik bermaydi.',
    'O''zbekiston YHQ, harakatni boshlash va manyovr qilish qoidalari',
    null,
    null,
    false,
    'easy'
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    11,
    '22222222-2222-4222-8222-222222222206',
    'Imtiyoz belgilari',
    'Rasmda ko''rsatilgan 2.5 «To''xtamasdan harakatlanish taqiqlangan» (STOP) belgisi o''rnatilgan joyda haydovchi qanday harakat qilishi shart?',
    '2.5 (STOP) belgisi to''xtash chizig''i oldida, agar u bo''lmasa kesishayotgan qatnov qismi chetida majburiy to''liq to''xtashni talab qiladi. Hatto kesishayotgan yo''lda mashina ko''rinmasa ham to''xtamasdan o''tish taqiqlanadi.',
    'O''zbekiston YHQ, 2.5 imtiyoz belgisi (STOP)',
    null,
    'sign-stop-2-5.svg',
    true,
    'easy'
  ),
  (
    '11111111-1111-4111-8111-111111111112',
    12,
    '22222222-2222-4222-8222-222222222206',
    'Imtiyoz belgilari',
    'Rasmdagi 2.4 «Yo''l bering» belgisi (uchi pastga qaragan uchburchak) haydovchidan nimani talab qiladi?',
    '2.4 «Yo''l bering» belgisi kesishayotgan asosiy yo''lda kelayotgan transport vositalariga yo''l berishni talab qiladi. Agar asosiy yo''lda xalaqit beriladigan transport vositasi bo''lmasa, to''liq to''xtamasdan ehtiyotkorlik bilan harakatni davom ettirish mumkin.',
    'O''zbekiston YHQ, 2.4 imtiyoz belgisi',
    null,
    'sign-yield-2-4.svg',
    true,
    'easy'
  ),
  (
    '11111111-1111-4111-8111-111111111113',
    13,
    '22222222-2222-4222-8222-222222222207',
    'Taqiqlovchi belgilar',
    'Rasmda ko''rsatilgan 3.20 «Quvib o''tish taqiqlangan» belgisi ta''sir zonasida qaysi transport vositasini quvib o''tishga ruxsat beriladi?',
    '3.20 belgisi barcha transport vositalarini quvib o''tishni taqiqlaydi, biroq soatiga 30 km dan kam tezlikda yuradigan sekin yurar transport vositalari, ot-arava, moped hamda kajavasiz ikki g''ildirakli mototsikllar bundan mustasno.',
    'O''zbekiston YHQ, 3.20 taqiqlovchi belgisi',
    null,
    'sign-no-overtaking-3-20.svg',
    true,
    'hard'
  ),
  (
    '11111111-1111-4111-8111-111111111114',
    14,
    '22222222-2222-4222-8222-222222222207',
    'Taqiqlovchi belgilar',
    'Rasmdagi 3.24 «Eng yuqori tezlik cheklangan» (60) belgisi yo''lning ushbu qismida nimani anglatadi?',
    '3.24 belgisi ko''rsatilgan raqamdan (60 km/soatdan) yuqori tezlikda harakatlanishni taqiqlaydi. Cheklov eng yaqin chorrahagacha, aholi punkti tugashigacha yoki bekor qiluvchi belgigacha amal qiladi.',
    'O''zbekiston YHQ, 3.24 taqiqlovchi belgisi',
    null,
    'sign-speed-60-3-24.svg',
    true,
    'easy'
  ),
  (
    '11111111-1111-4111-8111-111111111115',
    15,
    '22222222-2222-4222-8222-222222222208',
    'Ogohlantiruvchi va buyuruvchi belgilar',
    'Rasmdagi 1.20 «Piyodalar o''tish joyi» ogohlantiruvchi belgisi aholi punktlarida o''tish joyidan odatda qancha masofa oldin o''rnatiladi?',
    'Ogohlantiruvchi uchburchak belgilar haydovchini oldindagi xavf haqida oldindan xabardor qiladi: aholi punktlarida xavfli joydan 50–100 metr, aholi punktlaridan tashqarida esa 150–300 metr oldin o''rnatiladi.',
    'O''zbekiston YHQ, 1.20 ogohlantiruvchi belgisi',
    null,
    'sign-pedestrian-1-20.svg',
    true,
    'medium'
  ),
  (
    '11111111-1111-4111-8111-111111111116',
    16,
    '22222222-2222-4222-8222-222222222208',
    'Ogohlantiruvchi va buyuruvchi belgilar',
    'Rasmda ko''rsatilgan 4.3 «Aylanma harakatlanish» buyuruvchi belgisi haydovchiga nimani buyuradi?',
    '4.3 buyuruvchi belgisi faqat belgida ko''rsatilgan strelkalar yo''nalishi bo''yicha (soat miliga teskari) aylanma harakatlanishga ruxsat beradi. Bunday chorrahada aylanada ketayotgan transport vositalari ustuvorlikka ega.',
    'O''zbekiston YHQ, 4.3 buyuruvchi belgisi',
    null,
    'sign-roundabout-4-3.svg',
    true,
    'easy'
  )
on conflict (order_index) do update set
  category_id = excluded.category_id,
  topic_title = excluded.topic_title,
  question_text = excluded.question_text,
  explanation_text = excluded.explanation_text,
  rule_reference = excluded.rule_reference,
  illustration_key = excluded.illustration_key,
  image_url = excluded.image_url,
  is_road_sign = excluded.is_road_sign,
  difficulty = excluded.difficulty,
  updated_at = now();

-- 7.5 Yangi 12 ta savolning javob variantlari
insert into public.question_options (question_id, option_label, option_text, is_correct)
values
  -- Savol 5
  ('11111111-1111-4111-8111-111111111105', 'A', 'Aylana bo''ylab harakatlanayotgan transport vositalariga yo''l berishi shart', true),
  ('11111111-1111-4111-8111-111111111105', 'B', 'Kirayotgan haydovchi doimo ustunlikka ega, to''xtamasdan kiradi', false),
  ('11111111-1111-4111-8111-111111111105', 'C', 'Faqat jamoat transportiga yo''l beradi', false),
  ('11111111-1111-4111-8111-111111111105', 'D', 'Faqat o''ngdan kelayotgan mashinalarga yo''l beradi', false),
  -- Savol 6
  ('11111111-1111-4111-8111-111111111106', 'A', '10 km/soat', false),
  ('11111111-1111-4111-8111-111111111106', 'B', '20 km/soat', true),
  ('11111111-1111-4111-8111-111111111106', 'C', '30 km/soat', false),
  ('11111111-1111-4111-8111-111111111106', 'D', '40 km/soat', false),
  -- Savol 7
  ('11111111-1111-4111-8111-111111111107', 'A', '15 metrdan yaqin masofada', false),
  ('11111111-1111-4111-8111-111111111107', 'B', '30 metrdan yaqin masofada', false),
  ('11111111-1111-4111-8111-111111111107', 'C', '50 metrdan yaqin masofada', true),
  ('11111111-1111-4111-8111-111111111107', 'D', '100 metrdan yaqin masofada', false),
  -- Savol 8
  ('11111111-1111-4111-8111-111111111108', 'A', 'Faqat o''ngga burilishga ruxsat beradi', false),
  ('11111111-1111-4111-8111-111111111108', 'B', 'Barcha yo''nalishlarda transport va piyodalar harakati taqiqlanadi', true),
  ('11111111-1111-4111-8111-111111111108', 'C', 'To''g''riga harakatlanishga ruxsat beradi', false),
  ('11111111-1111-4111-8111-111111111108', 'D', 'Tezlikni oshirishni buyuradi', false),
  -- Savol 9
  ('11111111-1111-4111-8111-111111111109', 'A', 'Faqat tekis ikki bo''lakli magistral yo''lda', false),
  ('11111111-1111-4111-8111-111111111109', 'B', 'Piyodalar o''tish joylarida, ko''priklarda va ko''rinish cheklangan burilishlarda', true),
  ('11111111-1111-4111-8111-111111111109', 'C', 'Aholi punktidan tashqaridagi ochiq yo''llarda', false),
  ('11111111-1111-4111-8111-111111111109', 'D', 'Oldindagi mashina 40 km/soat tezlikda ketayotganda', false),
  -- Savol 10
  ('11111111-1111-4111-8111-111111111110', 'A', 'Manyovrni boshlagandan keyin yoqib, 10 soniyadan so''ng o''chiradi', false),
  ('11111111-1111-4111-8111-111111111110', 'B', 'Manyovrni boshlashdan oldindan yoqib, manyovr tugashi bilan darhol o''chiradi', true),
  ('11111111-1111-4111-8111-111111111110', 'C', 'Faqat tungi vaqtda yoqish kifoya', false),
  ('11111111-1111-4111-8111-111111111110', 'D', 'Orqada mashina bo''lmasa yoqmaslik mumkin', false),
  -- Savol 11
  ('11111111-1111-4111-8111-111111111111', 'A', 'Tezlikni sekinlashtirib, yo''l bo''sh bo''lsa to''xtamasdan o''tadi', false),
  ('11111111-1111-4111-8111-111111111111', 'B', 'To''xtash chizig''i yoki qatnov qismi chetida albatta to''liq to''xtab, yo''l beradi', true),
  ('11111111-1111-4111-8111-111111111111', 'C', 'Faqat qizil chiroq yonganda to''xtaydi', false),
  ('11111111-1111-4111-8111-111111111111', 'D', 'Tovush signali berib birinchi bo''lib o''tadi', false),
  -- Savol 12
  ('11111111-1111-4111-8111-111111111112', 'A', 'Asosiy yo''ldagi transport vositalariga yo''l berishni (xalaqit bo''lmasa to''liq to''xtash shart emas)', true),
  ('11111111-1111-4111-8111-111111111112', 'B', 'Barcha hollarda kamida 5 soniya to''liq to''xtab turishni', false),
  ('11111111-1111-4111-8111-111111111112', 'C', 'Asosiy yo''l boshlanganini va haydovchida ustunlik borligini', false),
  ('11111111-1111-4111-8111-111111111112', 'D', 'Oldinda tik nishablik borligini', false),
  -- Savol 13
  ('11111111-1111-4111-8111-111111111113', 'A', 'Hech qanday transport vositasini quvib o''tib bo''lmaydi', false),
  ('11111111-1111-4111-8111-111111111113', 'B', 'Sekin yurar (30 km/soatdan kam), ot-arava, moped va kajavasiz mototsikllarni', true),
  ('11111111-1111-4111-8111-111111111113', 'C', 'Faqat yuk avtomobillarini', false),
  ('11111111-1111-4111-8111-111111111113', 'D', 'Faqat chapga burilayotgan avtobuslarni', false),
  -- Savol 14
  ('11111111-1111-4111-8111-111111111114', 'A', '60 km/soatdan past tezlikda yurish taqiqlanadi', false),
  ('11111111-1111-4111-8111-111111111114', 'B', '60 km/soatdan yuqori tezlikda harakatlanish taqiqlanadi', true),
  ('11111111-1111-4111-8111-111111111114', 'C', 'Faqat yuk mashinalari uchun tavsiya etilgan tezlik', false),
  ('11111111-1111-4111-8111-111111111114', 'D', '60 metrdan keyin yo''l torayishini bildiradi', false),
  -- Savol 15
  ('11111111-1111-4111-8111-111111111115', 'A', '5–10 metr oldin', false),
  ('11111111-1111-4111-8111-111111111115', 'B', '50–100 metr oldin', true),
  ('11111111-1111-4111-8111-111111111115', 'C', '250–300 metr oldin', false),
  ('11111111-1111-4111-8111-111111111115', 'D', 'Bevosita o''tish chizig''ining o''zida', false),
  -- Savol 16
  ('11111111-1111-4111-8111-111111111116', 'A', 'Strelkalar yo''nalishi bo''yicha aylanma harakatlanishga ruxsat etilishini', true),
  ('11111111-1111-4111-8111-111111111116', 'B', 'Qayrilib olish taqiqlanganini', false),
  ('11111111-1111-4111-8111-111111111116', 'C', 'Aylanma yo''lda to''xtab turish joyi borligini', false),
  ('11111111-1111-4111-8111-111111111116', 'D', 'Faqat chapga burilish majburiyligini', false)
on conflict (question_id, option_label) do update set
  option_text = excluded.option_text,
  is_correct = excluded.is_correct;
