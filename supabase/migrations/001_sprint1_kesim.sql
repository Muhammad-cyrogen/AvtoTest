-- SPRINT 1 — kesim: minimal jadvallar va 4 ta namunaviy YHQ savoli
-- Avto Akademiya · O'zbekiston YHQ o'quv simulyatori

create extension if not exists "pgcrypto";

-- 1. Savollar jadvali
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  order_index integer not null unique,
  topic_title text not null,
  question_text text not null,
  explanation_text text not null,
  rule_reference text not null,
  illustration_key text,
  created_at timestamptz not null default now()
);

-- 2. Javob variantlari jadvali
create table if not exists public.question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  option_label text not null check (option_label in ('A', 'B', 'C', 'D')),
  option_text text not null,
  is_correct boolean not null default false,
  unique (question_id, option_label)
);

-- 3. Test urinishlari jadvali
create table if not exists public.test_attempts (
  id uuid primary key default gen_random_uuid(),
  mode text not null default 'sinov',
  status text not null default 'yakunlandi' check (status in ('boshlandi', 'yakunlandi', 'tugallanmagan')),
  total_questions integer not null,
  correct_count integer not null,
  wrong_count integer not null,
  answers jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- Minimal S1 RLS (S3'da auth va S4'da server-side imtihon tekshiruvi bilan kengaytiriladi)
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.test_attempts enable row level security;

drop policy if exists "S1: savollarni hamma o'qiy oladi" on public.questions;
create policy "S1: savollarni hamma o'qiy oladi"
  on public.questions for select
  using (true);

drop policy if exists "S1: variantlarni hamma o'qiy oladi" on public.question_options;
create policy "S1: variantlarni hamma o'qiy oladi"
  on public.question_options for select
  using (true);

drop policy if exists "S1: urinish yozish (anon/authenticated)" on public.test_attempts;
create policy "S1: urinish yozish (anon/authenticated)"
  on public.test_attempts for insert
  with check (true);

drop policy if exists "S1: urinishlarni o'qish" on public.test_attempts;
create policy "S1: urinishlarni o'qish"
  on public.test_attempts for select
  using (true);

-- 4 ta o'zimiz tayyorlagan (mualliflik-xolis) O'zbekiston YHQ savoli (idempotent seed)
with inserted_questions as (
  insert into public.questions (id, order_index, topic_title, question_text, explanation_text, rule_reference, illustration_key)
  values
    (
      '11111111-1111-4111-8111-111111111101',
      1,
      'Chorrahalardan o''tish qoidalari',
      'Teng ahamiyatli chorrahaga bir vaqtda oq va ko''k avtomobil yaqinlashdi. Ko''k avtomobil oq avtomobilning o''ng tomonidan kelmoqda. Qaysi haydovchi birinchi bo''lib harakatlanish huquqiga ega?',
      'Teng ahamiyatli yo''llar kesishmasida (svetofor va ustuvorlik belgilari yo''q chorrahada) haydovchi o''ng tomondan yaqinlashayotgan transport vositasiga yo''l berishi shart. Shuning uchun o''ng tomondagi ko''k avtomobil birinchi bo''lib o''tadi.',
      'O''zbekiston YHQ, teng ahamiyatli chorrahalar qoidasi (o''ng qo''l ustuvorligi)',
      'equal_crossroads'
    ),
    (
      '11111111-1111-4111-8111-111111111102',
      2,
      'Tezlik cheklovlari',
      'O''zbekiston aholi punktlarida (agar yo''l belgilari bilan boshqa tezlik ko''rsatilmagan bo''lsa) yengil avtomobillar uchun ruxsat etilgan eng yuqori harakatlanish tezligi qancha?',
      'O''zbekiston Yo''l harakati qoidalariga muvofiq, aholi punktlarida transport vositalarining harakatlanish tezligi soatiga 60 km dan oshmasligi kerak (turar joy dahalarida esa 20 km/soatgacha).',
      'O''zbekiston YHQ, harakatlanish tezligi bo''limi',
      null
    ),
    (
      '11111111-1111-4111-8111-111111111103',
      3,
      'To''xtash va to''xtab turish qoidalari',
      'Piyodalar o''tish joyidan (zebra chizig''idan) kamida necha metr masofada transport vositasini to''xtatish taqiqlanadi?',
      'Piyodalar o''tish joylarida va ulardan oldin 5 metrdan kam masofada transport vositalarini to''xtatish taqiqlanadi. Bu boshqa haydovchilar piyodani oldindan aniq ko''ra olishi uchun muhim.',
      'O''zbekiston YHQ, to''xtash va to''xtab turish qoidalari',
      null
    ),
    (
      '11111111-1111-4111-8111-111111111104',
      4,
      'Svetofor va tartibga soluvchi ishoralari',
      'Svetoforning miltillayotgan sariq chirog''i haydovchiga nimani bildiradi?',
      'Svetoforning miltillayotgan sariq chirog''i harakatlanishga ruxsat beradi, lekin chorraha yoki piyodalar o''tish joyi tartibga solinmaganini va ehtiyotkorlik bilan (ustuvorlik belgilari hamda o''ng qo''l qoidasiga amal qilib) o''tish kerakligini ogohlantiradi.',
      'O''zbekiston YHQ, svetofor ishoralari bo''limi',
      null
    )
  on conflict (order_index) do update set
    topic_title = excluded.topic_title,
    question_text = excluded.question_text,
    explanation_text = excluded.explanation_text,
    rule_reference = excluded.rule_reference,
    illustration_key = excluded.illustration_key
  returning id
)
insert into public.question_options (question_id, option_label, option_text, is_correct)
values
  -- Savol 1
  ('11111111-1111-4111-8111-111111111101', 'A', 'Chap tomondagi oq avtomobil birinchi o''tadi', false),
  ('11111111-1111-4111-8111-111111111101', 'B', 'O''ng tomondan yaqinlashayotgan ko''k avtomobil birinchi o''tadi', true),
  ('11111111-1111-4111-8111-111111111101', 'C', 'Tezligi yuqoriroq bo''lgan avtomobil birinchi o''tadi', false),
  ('11111111-1111-4111-8111-111111111101', 'D', 'Har ikkala avtomobil bir vaqtda harakatlanishi mumkin', false),
  -- Savol 2
  ('11111111-1111-4111-8111-111111111102', 'A', '50 km/soat', false),
  ('11111111-1111-4111-8111-111111111102', 'B', '60 km/soat', true),
  ('11111111-1111-4111-8111-111111111102', 'C', '70 km/soat', false),
  ('11111111-1111-4111-8111-111111111102', 'D', '80 km/soat', false),
  -- Savol 3
  ('11111111-1111-4111-8111-111111111103', 'A', '3 metrdan kam masofada', false),
  ('11111111-1111-4111-8111-111111111103', 'B', '5 metrdan kam masofada', true),
  ('11111111-1111-4111-8111-111111111103', 'C', '10 metrdan kam masofada', false),
  ('11111111-1111-4111-8111-111111111103', 'D', '15 metrdan kam masofada', false),
  -- Savol 4
  ('11111111-1111-4111-8111-111111111104', 'A', 'Harakatlanishni qat''iyan taqiqlaydi va to''xtashni talab qiladi', false),
  ('11111111-1111-4111-8111-111111111104', 'B', 'Harakatlanishga ruxsat beradi va tartibga solinmagan chorraha yoki o''tish joyi haqida ogohlantiradi', true),
  ('11111111-1111-4111-8111-111111111104', 'C', 'Faqat o''ngga burilishga ruxsat beradi', false),
  ('11111111-1111-4111-8111-111111111104', 'D', 'Svetofor buzilganini bildiradi, chorrahaga kirish mumkin emas', false)
on conflict (question_id, option_label) do update set
  option_text = excluded.option_text,
  is_correct = excluded.is_correct;
