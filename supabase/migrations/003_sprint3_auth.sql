-- SPRINT 3 — auth: Supabase Auth trigger, profiles/avatars Storage, qat'iy RLS va mehmon ma'lumotlarini bog'lash
-- Avto Akademiya · O'zbekiston YHQ o'quv simulyatori

-- ============================================================================
-- 1. XAVFSIZ YORDAMCHI SXEMA VA FUNKSIYALAR (PostgREST'ga ochilmaydi)
-- ============================================================================

create schema if not exists private;
grant usage on schema private to anon, authenticated;

-- Joriy so'rov yuborgan foydalanuvchi admin ekanini tekshiradi
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke execute on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

-- Mehmon brauzeri yuborgan x-client-id sarlavhasini xavfsiz o'qiydi
create or replace function private.request_client_id()
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when length(trim(coalesce(current_setting('request.headers', true)::jsonb ->> 'x-client-id', ''))) >= 8
    then trim(current_setting('request.headers', true)::jsonb ->> 'x-client-id')
    else null
  end;
$$;

revoke execute on function private.request_client_id() from public;
grant execute on function private.request_client_id() to anon, authenticated;

-- ============================================================================
-- 2. PROFILES JADVALINI S3 TALABLARIGA MOSLASH VA AVTO-TRIGGER
-- ============================================================================

-- V1'da plan maydoni bo'sh (null) qoldiriladi, v2'da free/premium ishlatiladi
alter table public.profiles
  alter column plan drop not null,
  alter column plan set default null;

alter table public.profiles drop constraint if exists profiles_plan_check;
alter table public.profiles
  add constraint profiles_plan_check
  check (plan is null or plan in ('free', 'premium'));

-- Yangi foydalanuvchi ro'yxatdan o'tganda avtomatik profiles yozuvini yaratish
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
  v_avatar_url text;
begin
  v_full_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    ''
  );
  v_avatar_url := nullif(trim(coalesce(
    new.raw_user_meta_data ->> 'avatar_url',
    new.raw_user_meta_data ->> 'picture',
    ''
  )), '');

  insert into public.profiles (id, full_name, email, avatar_url, role, preferred_lang, plan)
  values (
    new.id,
    v_full_name,
    new.email,
    v_avatar_url,
    'user',
    'uz_lat',
    null
  )
  on conflict (id) do update set
    email = coalesce(excluded.email, public.profiles.email),
    full_name = case
      when public.profiles.full_name = '' then excluded.full_name
      else public.profiles.full_name
    end,
    avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url),
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function private.handle_new_user();

-- Oddiy foydalanuvchi o'zining role yoki plan maydonini o'zgartira olmasligi uchun himoya
create or replace function private.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.updated_at := now();
  if auth.uid() is not null and not private.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Rolni o''zgartirishga ruxsat yo''q';
    end if;
    if new.plan is distinct from old.plan then
      raise exception 'Obuna rejasini o''zgartirishga ruxsat yo''q';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_update on public.profiles;
create trigger trg_guard_profile_update
  before update on public.profiles
  for each row
  execute function private.guard_profile_update();

-- Mavjud auth.users uchun (agar bo'lsa) profil backfill
insert into public.profiles (id, full_name, email, avatar_url, role, preferred_lang, plan)
select
  u.id,
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(u.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(u.email, ''), '@', 1), ''),
    ''
  ),
  u.email,
  nullif(trim(coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture', '')), ''),
  'user',
  'uz_lat',
  null
from auth.users u
on conflict (id) do nothing;

-- ============================================================================
-- 3. SAVED_QUESTIONS VA INDEKSLARNI USER_ID UCHUN MOSLASH
-- ============================================================================

alter table public.saved_questions
  alter column client_id drop not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'saved_questions_user_question_key'
      and conrelid = 'public.saved_questions'::regclass
  ) then
    alter table public.saved_questions
      add constraint saved_questions_user_question_key unique (user_id, question_id);
  end if;
end $$;

create index if not exists idx_test_attempts_user_created
  on public.test_attempts (user_id, created_at desc);

create index if not exists idx_test_attempts_client_created
  on public.test_attempts (client_id, created_at desc);

create index if not exists idx_attempt_answers_user_answered
  on public.attempt_answers (user_id, answered_at desc);

create index if not exists idx_saved_questions_user_created
  on public.saved_questions (user_id, created_at desc);

create index if not exists idx_question_reports_user_id
  on public.question_reports (user_id);

-- ============================================================================
-- 4. MEHMON MA'LUMOTLARINI KIRGAN FOYDALANUVCHIGA BOG'LASH RPC FUNKSIYASI
-- ============================================================================

create or replace function public.claim_guest_data(p_client_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_header_client_id text := private.request_client_id();
  v_attempts_count integer := 0;
  v_answers_count integer := 0;
  v_saved_count integer := 0;
  v_reports_count integer := 0;
begin
  if v_uid is null then
    raise exception 'Avval tizimga kiring';
  end if;

  if p_client_id is null or length(trim(p_client_id)) < 8 then
    return jsonb_build_object('claimed', false);
  end if;

  -- Faqat ayni brauzer sarlavhasidagi client_id ma'lumotlarini bog'lashga ruxsat
  if v_header_client_id is distinct from trim(p_client_id) then
    return jsonb_build_object('claimed', false);
  end if;

  update public.test_attempts
  set user_id = v_uid
  where user_id is null
    and client_id = v_header_client_id;
  get diagnostics v_attempts_count = row_count;

  update public.attempt_answers
  set user_id = v_uid
  where user_id is null
    and client_id = v_header_client_id;
  get diagnostics v_answers_count = row_count;

  insert into public.saved_questions (user_id, client_id, question_id, created_at)
  select v_uid, null, sq.question_id, sq.created_at
  from public.saved_questions sq
  where sq.user_id is null
    and sq.client_id = v_header_client_id
  on conflict (user_id, question_id) do nothing;
  get diagnostics v_saved_count = row_count;

  delete from public.saved_questions
  where user_id is null
    and client_id = v_header_client_id;

  update public.question_reports
  set user_id = v_uid
  where user_id is null
    and client_id = v_header_client_id;
  get diagnostics v_reports_count = row_count;

  return jsonb_build_object(
    'claimed', true,
    'attempts', v_attempts_count,
    'answers', v_answers_count,
    'saved', v_saved_count,
    'reports', v_reports_count
  );
end;
$$;

revoke execute on function public.claim_guest_data(text) from public, anon;
grant execute on function public.claim_guest_data(text) to authenticated;

-- ============================================================================
-- 5. BARCHA JADVALLARDA QAT'IY RLS QOIDALARI
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.exam_settings enable row level security;
alter table public.test_attempts enable row level security;
alter table public.attempt_answers enable row level security;
alter table public.saved_questions enable row level security;
alter table public.question_reports enable row level security;

-- 5.1 profiles
drop policy if exists "S2: foydalanuvchi o'z profilini o'qiydi" on public.profiles;
drop policy if exists "S2: foydalanuvchi o'z profilini yangilaydi" on public.profiles;
drop policy if exists "S3: profilni o'qish (o'zi yoki admin)" on public.profiles;
drop policy if exists "S3: profilni yangilash (o'zi yoki admin)" on public.profiles;

create policy "S3: profilni o'qish (o'zi yoki admin)"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()));

create policy "S3: profilni yangilash (o'zi yoki admin)"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id or (select private.is_admin()))
  with check ((select auth.uid()) = id or (select private.is_admin()));

-- 5.2 categories (o'qish: hamma, yozish: faqat admin)
drop policy if exists "S2: kategoriyalarni hamma o'qiy oladi" on public.categories;
drop policy if exists "S3: kategoriyalarni o'qish" on public.categories;
drop policy if exists "S3: kategoriyalarni admin boshqaradi (insert)" on public.categories;
drop policy if exists "S3: kategoriyalarni admin boshqaradi (update)" on public.categories;
drop policy if exists "S3: kategoriyalarni admin boshqaradi (delete)" on public.categories;

create policy "S3: kategoriyalarni o'qish"
  on public.categories for select
  to anon, authenticated
  using (true);

create policy "S3: kategoriyalarni admin boshqaradi (insert)"
  on public.categories for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "S3: kategoriyalarni admin boshqaradi (update)"
  on public.categories for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "S3: kategoriyalarni admin boshqaradi (delete)"
  on public.categories for delete
  to authenticated
  using ((select private.is_admin()));

-- 5.3 questions (o'qish: hamma, yozish: faqat admin)
drop policy if exists "S1: savollarni hamma o'qiy oladi" on public.questions;
drop policy if exists "S3: savollarni o'qish" on public.questions;
drop policy if exists "S3: savollarni admin boshqaradi (insert)" on public.questions;
drop policy if exists "S3: savollarni admin boshqaradi (update)" on public.questions;
drop policy if exists "S3: savollarni admin boshqaradi (delete)" on public.questions;

create policy "S3: savollarni o'qish"
  on public.questions for select
  to anon, authenticated
  using (true);

create policy "S3: savollarni admin boshqaradi (insert)"
  on public.questions for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "S3: savollarni admin boshqaradi (update)"
  on public.questions for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "S3: savollarni admin boshqaradi (delete)"
  on public.questions for delete
  to authenticated
  using ((select private.is_admin()));

-- 5.4 question_options (o'qish: hamma, yozish: faqat admin; S4'da imtihon javobi server tarafda yashiriladi)
drop policy if exists "S1: variantlarni hamma o'qiy oladi" on public.question_options;
drop policy if exists "S3: variantlarni o'qish" on public.question_options;
drop policy if exists "S3: variantlarni admin boshqaradi (insert)" on public.question_options;
drop policy if exists "S3: variantlarni admin boshqaradi (update)" on public.question_options;
drop policy if exists "S3: variantlarni admin boshqaradi (delete)" on public.question_options;

create policy "S3: variantlarni o'qish"
  on public.question_options for select
  to anon, authenticated
  using (true);

create policy "S3: variantlarni admin boshqaradi (insert)"
  on public.question_options for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "S3: variantlarni admin boshqaradi (update)"
  on public.question_options for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "S3: variantlarni admin boshqaradi (delete)"
  on public.question_options for delete
  to authenticated
  using ((select private.is_admin()));

-- 5.5 exam_settings (o'qish: hamma, yozish: faqat admin)
drop policy if exists "S2: imtihon sozlamalarini hamma o'qiy oladi" on public.exam_settings;
drop policy if exists "S3: imtihon sozlamalarini o'qish" on public.exam_settings;
drop policy if exists "S3: imtihon sozlamalarini admin yangilaydi" on public.exam_settings;

create policy "S3: imtihon sozlamalarini o'qish"
  on public.exam_settings for select
  to anon, authenticated
  using (true);

create policy "S3: imtihon sozlamalarini admin yangilaydi"
  on public.exam_settings for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- 5.6 test_attempts (kirgan foydalanuvchi faqat o'zini, mehmon faqat o'z x-client-id yozuvini ko'radi)
drop policy if exists "S1: urinish yozish (anon/authenticated)" on public.test_attempts;
drop policy if exists "S1: urinishlarni o'qish" on public.test_attempts;
drop policy if exists "S3: urinishlarni o'qish (auth)" on public.test_attempts;
drop policy if exists "S3: urinish yozish (auth)" on public.test_attempts;
drop policy if exists "S3: urinishni yangilash (auth)" on public.test_attempts;
drop policy if exists "S3: urinishlarni o'qish (mehmon)" on public.test_attempts;
drop policy if exists "S3: urinish yozish (mehmon)" on public.test_attempts;

create policy "S3: urinishlarni o'qish (auth)"
  on public.test_attempts for select
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

create policy "S3: urinish yozish (auth)"
  on public.test_attempts for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "S3: urinishni yangilash (auth)"
  on public.test_attempts for update
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()))
  with check ((select auth.uid()) = user_id or (select private.is_admin()));

create policy "S3: urinishlarni o'qish (mehmon)"
  on public.test_attempts for select
  to anon
  using (
    user_id is null
    and client_id is not null
    and client_id = (select private.request_client_id())
  );

create policy "S3: urinish yozish (mehmon)"
  on public.test_attempts for insert
  to anon
  with check (
    user_id is null
    and client_id is not null
    and client_id = (select private.request_client_id())
  );

-- 5.7 attempt_answers
drop policy if exists "S2: urinish javoblarini o'qish" on public.attempt_answers;
drop policy if exists "S2: urinish javobini yozish" on public.attempt_answers;
drop policy if exists "S2: urinish javobini yangilash" on public.attempt_answers;
drop policy if exists "S3: javoblarni o'qish (auth)" on public.attempt_answers;
drop policy if exists "S3: javob yozish (auth)" on public.attempt_answers;
drop policy if exists "S3: javob yangilash (auth)" on public.attempt_answers;
drop policy if exists "S3: javoblarni o'qish (mehmon)" on public.attempt_answers;
drop policy if exists "S3: javob yozish (mehmon)" on public.attempt_answers;
drop policy if exists "S3: javob yangilash (mehmon)" on public.attempt_answers;

create policy "S3: javoblarni o'qish (auth)"
  on public.attempt_answers for select
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

create policy "S3: javob yozish (auth)"
  on public.attempt_answers for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "S3: javob yangilash (auth)"
  on public.attempt_answers for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "S3: javoblarni o'qish (mehmon)"
  on public.attempt_answers for select
  to anon
  using (
    user_id is null
    and client_id is not null
    and client_id = (select private.request_client_id())
  );

create policy "S3: javob yozish (mehmon)"
  on public.attempt_answers for insert
  to anon
  with check (
    user_id is null
    and client_id is not null
    and client_id = (select private.request_client_id())
  );

create policy "S3: javob yangilash (mehmon)"
  on public.attempt_answers for update
  to anon
  using (
    user_id is null
    and client_id is not null
    and client_id = (select private.request_client_id())
  )
  with check (
    user_id is null
    and client_id is not null
    and client_id = (select private.request_client_id())
  );

-- 5.8 saved_questions
drop policy if exists "S2: saqlangan savollarni o'qish" on public.saved_questions;
drop policy if exists "S2: savolni saqlash" on public.saved_questions;
drop policy if exists "S2: saqlangan savolni yangilash" on public.saved_questions;
drop policy if exists "S2: saqlangan savolni o'chirish" on public.saved_questions;
drop policy if exists "S3: saqlanganlarni o'qish (auth)" on public.saved_questions;
drop policy if exists "S3: saqlash (auth)" on public.saved_questions;
drop policy if exists "S3: saqlanganni yangilash (auth)" on public.saved_questions;
drop policy if exists "S3: saqlanganni o'chirish (auth)" on public.saved_questions;
drop policy if exists "S3: saqlanganlarni o'qish (mehmon)" on public.saved_questions;
drop policy if exists "S3: saqlash (mehmon)" on public.saved_questions;
drop policy if exists "S3: saqlanganni yangilash (mehmon)" on public.saved_questions;
drop policy if exists "S3: saqlanganni o'chirish (mehmon)" on public.saved_questions;

create policy "S3: saqlanganlarni o'qish (auth)"
  on public.saved_questions for select
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

create policy "S3: saqlash (auth)"
  on public.saved_questions for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "S3: saqlanganni yangilash (auth)"
  on public.saved_questions for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "S3: saqlanganni o'chirish (auth)"
  on public.saved_questions for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "S3: saqlanganlarni o'qish (mehmon)"
  on public.saved_questions for select
  to anon
  using (
    user_id is null
    and client_id is not null
    and client_id = (select private.request_client_id())
  );

create policy "S3: saqlash (mehmon)"
  on public.saved_questions for insert
  to anon
  with check (
    user_id is null
    and client_id is not null
    and client_id = (select private.request_client_id())
  );

create policy "S3: saqlanganni yangilash (mehmon)"
  on public.saved_questions for update
  to anon
  using (
    user_id is null
    and client_id is not null
    and client_id = (select private.request_client_id())
  )
  with check (
    user_id is null
    and client_id is not null
    and client_id = (select private.request_client_id())
  );

create policy "S3: saqlanganni o'chirish (mehmon)"
  on public.saved_questions for delete
  to anon
  using (
    user_id is null
    and client_id is not null
    and client_id = (select private.request_client_id())
  );

-- 5.9 question_reports
drop policy if exists "S2: shikoyat yuborish" on public.question_reports;
drop policy if exists "S2: shikoyatlarni o'qish" on public.question_reports;
drop policy if exists "S3: shikoyat yuborish (auth)" on public.question_reports;
drop policy if exists "S3: shikoyatlarni o'qish (auth)" on public.question_reports;
drop policy if exists "S3: shikoyatni admin yangilaydi" on public.question_reports;
drop policy if exists "S3: shikoyatni admin o'chiradi" on public.question_reports;

create policy "S3: shikoyat yuborish (auth)"
  on public.question_reports for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "S3: shikoyatlarni o'qish (auth)"
  on public.question_reports for select
  to authenticated
  using ((select auth.uid()) = user_id or (select private.is_admin()));

create policy "S3: shikoyatni admin yangilaydi"
  on public.question_reports for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "S3: shikoyatni admin o'chiradi"
  on public.question_reports for delete
  to authenticated
  using ((select private.is_admin()));

-- ============================================================================
-- 6. SUPABASE STORAGE: AVATARS BUCKET VA QUESTION-IMAGES QOIDALARINI QAT'IYLASHTIRISH
-- ============================================================================

-- 6.1 question-images: faqat admin yuklashi/yangilashi mumkin
drop policy if exists "S2: savol rasmini yuklash" on storage.objects;
drop policy if exists "S2: savol rasmini yangilash" on storage.objects;
drop policy if exists "S3: savol rasmini admin yuklaydi" on storage.objects;
drop policy if exists "S3: savol rasmini admin yangilaydi" on storage.objects;
drop policy if exists "S3: savol rasmini admin o'chiradi" on storage.objects;

create policy "S3: savol rasmini admin yuklaydi"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'question-images' and (select private.is_admin()));

create policy "S3: savol rasmini admin yangilaydi"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'question-images' and (select private.is_admin()))
  with check (bucket_id = 'question-images' and (select private.is_admin()));

create policy "S3: savol rasmini admin o'chiradi"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'question-images' and (select private.is_admin()));

-- 6.2 avatars: profil rasmlari (har foydalanuvchi faqat o'z auth.uid() papkasiga yuklaydi)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update set
  public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "S3: avatarlarni hamma ko'ra oladi" on storage.objects;
drop policy if exists "S3: foydalanuvchi o'z avatarini yuklaydi" on storage.objects;
drop policy if exists "S3: foydalanuvchi o'z avatarini yangilaydi" on storage.objects;
drop policy if exists "S3: foydalanuvchi o'z avatarini o'chiradi" on storage.objects;

create policy "S3: avatarlarni hamma ko'ra oladi"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'avatars');

create policy "S3: foydalanuvchi o'z avatarini yuklaydi"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "S3: foydalanuvchi o'z avatarini yangilaydi"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "S3: foydalanuvchi o'z avatarini o'chiradi"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
