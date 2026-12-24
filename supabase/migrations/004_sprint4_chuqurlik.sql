-- SPRINT 4 — chuqurlik: server-side imtihon RPC funksiyalari, javob kalitlarini yashirish,
-- rasmiy va erkin imtihon sessiyalari, uzilishdan davom ettirish, tugallanmagan holat va shikoyatlar.
-- Avto Akademiya · O'zbekiston YHQ o'quv simulyatori

-- ============================================================================
-- 1. TEST_ATTEMPTS JADVALINI SESSIYA BOSHQARUVI UCHUN KENGAYTIRISH
-- ============================================================================

alter table public.test_attempts
  add column if not exists question_ids uuid[] not null default '{}',
  add column if not exists exam_subtype text,
  add column if not exists difficulty_filter text,
  add column if not exists time_limit_seconds integer,
  add column if not exists pass_threshold integer,
  add column if not exists expires_at timestamptz,
  add column if not exists current_index integer not null default 0,
  add column if not exists title text;

alter table public.test_attempts drop constraint if exists test_attempts_exam_subtype_check;
alter table public.test_attempts
  add constraint test_attempts_exam_subtype_check
  check (exam_subtype is null or exam_subtype in ('official', 'custom'));

alter table public.test_attempts drop constraint if exists test_attempts_difficulty_filter_check;
alter table public.test_attempts
  add constraint test_attempts_difficulty_filter_check
  check (difficulty_filter is null or difficulty_filter in ('all', 'easy', 'medium', 'hard'));

alter table public.test_attempts drop constraint if exists test_attempts_time_limit_seconds_check;
alter table public.test_attempts
  add constraint test_attempts_time_limit_seconds_check
  check (time_limit_seconds is null or time_limit_seconds > 0);

alter table public.test_attempts drop constraint if exists test_attempts_pass_threshold_check;
alter table public.test_attempts
  add constraint test_attempts_pass_threshold_check
  check (pass_threshold is null or pass_threshold >= 1);

alter table public.test_attempts drop constraint if exists test_attempts_current_index_check;
alter table public.test_attempts
  add constraint test_attempts_current_index_check
  check (current_index >= 0);

-- Faol sessiyalarni tez topish uchun qisman indekslar
create index if not exists idx_test_attempts_user_active
  on public.test_attempts (user_id, created_at desc)
  where status = 'boshlandi' and user_id is not null;

create index if not exists idx_test_attempts_client_active
  on public.test_attempts (client_id, created_at desc)
  where status = 'boshlandi' and user_id is null;

-- ============================================================================
-- 2. RASMIY 20 SAVOLLIK IMTIHON UCHUN QO'SHIMCHA 4 TA MUALLIFLIK-XOLIS YHQ SAVOLI
-- (Jami 20 ta savol; barchasi o'zimiz tayyorlagan matnlar)
-- ============================================================================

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
    '11111111-1111-4111-8111-111111111117',
    17,
    '22222222-2222-4222-8222-222222222202',
    'Tezlik cheklovlari',
    'Aholi punktlaridan tashqaridagi oddiy yo''llarda (avtomagistral bo''lmagan) yengil avtomobillar uchun ruxsat etilgan eng yuqori tezlik qancha?',
    'O''zbekiston Yo''l harakati qoidalariga muvofiq, aholi punktlaridan tashqaridagi yo''llarda yengil avtomobillarning eng yuqori harakatlanish tezligi soatiga 100 km dan oshmasligi kerak (agar yo''l belgilari bilan boshqa chegara belgilanmagan bo''lsa).',
    'O''zbekiston YHQ, harakatlanish tezligi bo''limi',
    null,
    null,
    false,
    'medium'
  ),
  (
    '11111111-1111-4111-8111-111111111118',
    18,
    '22222222-2222-4222-8222-222222222201',
    'Chorrahalardan o''tish qoidalari',
    'Teng ahamiyatli chorrahada chapga burilayotgan yoki qayrilib olayotgan haydovchi qarama-qarshi yo''nalishdan to''g''riga harakatlanayotgan transport vositasiga nisbatan qanday harakat qilishi shart?',
    'Chapga burilish yoki qayrilib olish vaqtida qarama-qarshi yo''nalishdan to''g''riga yoki o''ngga harakatlanayotgan transport vositalari haydovchining o''ng tomonida qoladi. Shu sababli ularga yo''l berish shart.',
    'O''zbekiston YHQ, teng ahamiyatli chorrahalardan o''tish qoidasi',
    null,
    null,
    false,
    'hard'
  ),
  (
    '11111111-1111-4111-8111-111111111119',
    19,
    '22222222-2222-4222-8222-222222222203',
    'To''xtash va to''xtab turish',
    'Chorrahada qatnov qismlari kesishmasining chetidan kamida necha metr masofada transport vositasini to''xtatish taqiqlanadi?',
    'Qatnov qismlari kesishmasida va kesishma chetidan 5 metrdan kam masofada to''xtash taqiqlanadi. Bu chorrahada ko''rinishni to''sib qo''ymaslik va boshqa transport vositalarining burilishiga xalaqit bermaslik uchun zarur.',
    'O''zbekiston YHQ, to''xtash va to''xtab turish qoidalari',
    null,
    null,
    false,
    'hard'
  ),
  (
    '11111111-1111-4111-8111-111111111120',
    20,
    '22222222-2222-4222-8222-222222222204',
    'Svetofor va tartibga soluvchi',
    'Svetoforning asosiy qizil chirog''i bilan bir vaqtda qo''shimcha tarmog''idagi yashil strelka yonganda haydovchi qanday harakat qilishi kerak?',
    'Qizil yoki sariq asosiy chiroq bilan birga yongan qo''shimcha yashil strelka ko''rsatilgan yo''nalishda harakatlanishga ruxsat beradi, biroq haydovchi boshqa yo''nalishlardan harakatlanayotgan barcha transport vositalariga yo''l berishi shart.',
    'O''zbekiston YHQ, svetoforning qo''shimcha tarmoq ishorasi',
    null,
    null,
    false,
    'hard'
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

insert into public.question_options (question_id, option_label, option_text, is_correct)
values
  -- Savol 17
  ('11111111-1111-4111-8111-111111111117', 'A', '80 km/soat', false),
  ('11111111-1111-4111-8111-111111111117', 'B', '90 km/soat', false),
  ('11111111-1111-4111-8111-111111111117', 'C', '100 km/soat', true),
  ('11111111-1111-4111-8111-111111111117', 'D', '120 km/soat', false),
  -- Savol 18
  ('11111111-1111-4111-8111-111111111118', 'A', 'Qarama-qarshi yo''nalishdan to''g''riga yoki o''ngga ketayotgan transportga yo''l berishi shart', true),
  ('11111111-1111-4111-8111-111111111118', 'B', 'Birinchi bo''lib buriladi, chunki u chorrahaga oldin kirgan', false),
  ('11111111-1111-4111-8111-111111111118', 'C', 'Faqat yuk avtomobillariga yo''l beradi', false),
  ('11111111-1111-4111-8111-111111111118', 'D', 'Tovush signali berib to''xtamasdan o''tadi', false),
  -- Savol 19
  ('11111111-1111-4111-8111-111111111119', 'A', '3 metrdan kam masofada', false),
  ('11111111-1111-4111-8111-111111111119', 'B', '5 metrdan kam masofada', true),
  ('11111111-1111-4111-8111-111111111119', 'C', '10 metrdan kam masofada', false),
  ('11111111-1111-4111-8111-111111111119', 'D', '15 metrdan kam masofada', false),
  -- Savol 20
  ('11111111-1111-4111-8111-111111111120', 'A', 'Harakatlanish qat''iyan taqiqlanadi, asosiy yashil chiroqni kutadi', false),
  ('11111111-1111-4111-8111-111111111120', 'B', 'Ustunlikka ega bo''lib to''xtamasdan birinchi o''tadi', false),
  ('11111111-1111-4111-8111-111111111120', 'C', 'Boshqa yo''nalishlardan kelayotgan transport vositalariga yo''l berib, strelka yo''nalishida harakatlanadi', true),
  ('11111111-1111-4111-8111-111111111120', 'D', 'Faqat o''ngdan kelayotgan mashinalarga yo''l beradi', false)
on conflict (question_id, option_label) do update set
  option_text = excluded.option_text,
  is_correct = excluded.is_correct;

-- ============================================================================
-- 3. TO'G'RI JAVOB KALITINI KLIENTDAN YASHIRISH (USTUN DARAJASIDA HIMOYA)
-- ============================================================================

-- anon va authenticated rollar question_options.is_correct ustunini to'g'ridan-to'g'ri o'qiy olmaydi.
-- To'g'ri javob faqat server-side RPC funksiyalar orqali tekshiriladi va faqat kerakli paytda ochiladi.
revoke select on public.question_options from anon, authenticated;
grant select (id, question_id, option_label, option_text, option_text_ru)
  on public.question_options to anon, authenticated;

-- attempt_answers: imtihon paytida ('boshlandi') to'g'ri/noto'g'ri holati ko'rinmasligi va
-- chala ('tugallanmagan') javoblar statistikaga kirmasligi uchun SELECT siyosatini aniqlashtiramiz.
drop policy if exists "S3: javoblarni o'qish (auth)" on public.attempt_answers;
drop policy if exists "S3: javoblarni o'qish (mehmon)" on public.attempt_answers;

create policy "S4: javoblarni o'qish (auth)"
  on public.attempt_answers for select
  to authenticated
  using (
    (select private.is_admin())
    or (
      (select auth.uid()) = user_id
      and exists (
        select 1
        from public.test_attempts ta
        where ta.id = attempt_id
          and ta.status = 'yakunlandi'
      )
    )
  );

create policy "S4: javoblarni o'qish (mehmon)"
  on public.attempt_answers for select
  to anon
  using (
    user_id is null
    and client_id is not null
    and client_id = (select private.request_client_id())
    and exists (
      select 1
      from public.test_attempts ta
      where ta.id = attempt_id
        and ta.status = 'yakunlandi'
    )
  );

-- ============================================================================
-- 4. ICHKI YORDAMCHI FUNKSIYALAR (private sxema — tashqi REST'ga yopiq)
-- ============================================================================

create or replace function private.session_owner_matches(p_user_id uuid, p_client_id text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select case
    when (select auth.uid()) is not null then p_user_id = (select auth.uid())
    else p_user_id is null
      and p_client_id is not null
      and p_client_id = (select private.request_client_id())
  end;
$$;

revoke execute on function private.session_owner_matches(uuid, text) from public;
grant execute on function private.session_owner_matches(uuid, text) to anon, authenticated;

-- Savollarni xavfsiz (is_correct va izohsiz) tartiblangan JSON massiv sifatida yig'ish
create or replace function private.build_safe_questions_json(p_question_ids uuid[])
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', q.id,
        'order_index', q.order_index,
        'category_id', q.category_id,
        'topic_title', q.topic_title,
        'question_text', q.question_text,
        'illustration_key', q.illustration_key,
        'image_url', q.image_url,
        'is_road_sign', q.is_road_sign,
        'difficulty', q.difficulty,
        'question_options', coalesce(
          (
            select jsonb_agg(
              jsonb_build_object(
                'id', qo.id,
                'question_id', qo.question_id,
                'option_label', qo.option_label,
                'option_text', qo.option_text
              )
              order by case qo.option_label
                when 'A' then 1
                when 'B' then 2
                when 'C' then 3
                when 'D' then 4
                else 99
              end
            )
            from public.question_options qo
            where qo.question_id = q.id
          ),
          '[]'::jsonb
        )
      )
      order by ord.pos
    ),
    '[]'::jsonb
  )
  from unnest(p_question_ids) with ordinality as ord(q_id, pos)
  join public.questions q on q.id = ord.q_id;
$$;

revoke execute on function private.build_safe_questions_json(uuid[]) from public, anon, authenticated;

-- Yakunlangan test uchun to'liq (is_correct va izohlar bilan) JSON massiv yig'ish
create or replace function private.build_graded_questions_json(p_question_ids uuid[])
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', q.id,
        'order_index', q.order_index,
        'category_id', q.category_id,
        'topic_title', q.topic_title,
        'question_text', q.question_text,
        'explanation_text', q.explanation_text,
        'rule_reference', q.rule_reference,
        'illustration_key', q.illustration_key,
        'image_url', q.image_url,
        'is_road_sign', q.is_road_sign,
        'difficulty', q.difficulty,
        'question_options', coalesce(
          (
            select jsonb_agg(
              jsonb_build_object(
                'id', qo.id,
                'question_id', qo.question_id,
                'option_label', qo.option_label,
                'option_text', qo.option_text,
                'is_correct', qo.is_correct
              )
              order by case qo.option_label
                when 'A' then 1
                when 'B' then 2
                when 'C' then 3
                when 'D' then 4
                else 99
              end
            )
            from public.question_options qo
            where qo.question_id = q.id
          ),
          '[]'::jsonb
        )
      )
      order by ord.pos
    ),
    '[]'::jsonb
  )
  from unnest(p_question_ids) with ordinality as ord(q_id, pos)
  join public.questions q on q.id = ord.q_id;
$$;

revoke execute on function private.build_graded_questions_json(uuid[]) from public, anon, authenticated;

-- Urinishni serverda baholab yakunlash (ham oddiy yakunlash, ham vaqt tugashi uchun)
create or replace function private.finalize_attempt_internal(
  p_attempt_id uuid,
  p_timed_out boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempt public.test_attempts%rowtype;
  v_q_ids uuid[];
  v_total integer;
  v_correct integer := 0;
  v_wrong integer := 0;
  v_duration integer;
  v_pass_threshold integer;
  v_passed boolean;
  v_selected_map jsonb := '{}'::jsonb;
  v_answers_json jsonb := '[]'::jsonb;
  v_q_id uuid;
  v_selected_opt_id uuid;
  v_selected_label text;
  v_is_correct boolean;
begin
  select * into v_attempt
  from public.test_attempts
  where id = p_attempt_id
  for update;

  if not found then
    raise exception 'Test sessiyasi topilmadi';
  end if;

  v_q_ids := v_attempt.question_ids;

  -- Agar eski S1-S3 urinishida question_ids bo'sh bo'lsa, attempt_answers'dan tiklaymiz
  if coalesce(array_length(v_q_ids, 1), 0) = 0 then
    select coalesce(array_agg(aa.question_id order by aa.answered_at), '{}'::uuid[])
    into v_q_ids
    from public.attempt_answers aa
    where aa.attempt_id = p_attempt_id;
  end if;

  v_total := coalesce(array_length(v_q_ids, 1), 0);

  if v_attempt.status = 'boshlandi' then
    -- Har bir savolni serverdagi question_options.is_correct bo'yicha tekshiramiz
    foreach v_q_id in array v_q_ids loop
      select aa.selected_option_id
      into v_selected_opt_id
      from public.attempt_answers aa
      where aa.attempt_id = p_attempt_id
        and aa.question_id = v_q_id;

      if v_selected_opt_id is not null then
        select qo.is_correct, qo.option_label
        into v_is_correct, v_selected_label
        from public.question_options qo
        where qo.id = v_selected_opt_id
          and qo.question_id = v_q_id;

        v_is_correct := coalesce(v_is_correct, false);
        v_selected_label := coalesce(v_selected_label, '');

        update public.attempt_answers
        set is_correct = v_is_correct
        where attempt_id = p_attempt_id
          and question_id = v_q_id;

        v_selected_map := v_selected_map || jsonb_build_object(v_q_id::text, v_selected_opt_id::text);
      else
        v_is_correct := false;
        v_selected_label := '';
        -- Vaqt tugaganda belgilanmagan savollar ham xatolar ro'yxatida ko'rinishi uchun yozamiz
        insert into public.attempt_answers (
          attempt_id,
          question_id,
          selected_option_id,
          is_correct,
          user_id,
          client_id,
          answered_at
        )
        values (
          p_attempt_id,
          v_q_id,
          null,
          false,
          v_attempt.user_id,
          v_attempt.client_id,
          now()
        )
        on conflict (attempt_id, question_id) do update set
          is_correct = false;
      end if;

      if v_is_correct then
        v_correct := v_correct + 1;
      end if;

      v_answers_json := v_answers_json || jsonb_build_array(
        jsonb_build_object(
          'question_id', v_q_id,
          'selected_option_id', coalesce(v_selected_opt_id::text, ''),
          'selected_label', v_selected_label,
          'is_correct', v_is_correct
        )
      );
    end loop;

    v_wrong := greatest(0, v_total - v_correct);

    v_duration := greatest(1, extract(epoch from (now() - v_attempt.created_at))::integer);
    if v_attempt.time_limit_seconds is not null then
      v_duration := least(v_attempt.time_limit_seconds, v_duration);
    end if;

    v_pass_threshold := coalesce(
      v_attempt.pass_threshold,
      greatest(1, ceil(v_total * 0.75)::integer)
    );
    v_passed := v_total > 0 and v_correct >= v_pass_threshold;

    update public.test_attempts
    set
      status = 'yakunlandi',
      total_questions = v_total,
      correct_count = v_correct,
      wrong_count = v_wrong,
      duration_seconds = v_duration,
      passed = v_passed,
      completed_at = now(),
      answers = v_answers_json
    where id = p_attempt_id
    returning * into v_attempt;
  else
    -- Allaqachon yakunlangan yoki tugallanmagan urinish uchun tanlangan javoblar xaritasini yig'amiz
    select coalesce(
      jsonb_object_agg(aa.question_id::text, aa.selected_option_id::text)
        filter (where aa.selected_option_id is not null),
      '{}'::jsonb
    )
    into v_selected_map
    from public.attempt_answers aa
    where aa.attempt_id = p_attempt_id;

    if v_selected_map = '{}'::jsonb and jsonb_typeof(v_attempt.answers) = 'array' then
      select coalesce(
        jsonb_object_agg(elem ->> 'question_id', elem ->> 'selected_option_id')
          filter (where coalesce(elem ->> 'selected_option_id', '') <> ''),
        '{}'::jsonb
      )
      into v_selected_map
      from jsonb_array_elements(v_attempt.answers) elem;
    end if;
  end if;

  return jsonb_build_object(
    'attempt', jsonb_build_object(
      'id', v_attempt.id,
      'mode', v_attempt.mode,
      'exam_subtype', v_attempt.exam_subtype,
      'filter_type', v_attempt.filter_type,
      'category_id', v_attempt.category_id,
      'difficulty_filter', v_attempt.difficulty_filter,
      'title', v_attempt.title,
      'status', v_attempt.status,
      'total_questions', v_attempt.total_questions,
      'correct_count', v_attempt.correct_count,
      'wrong_count', v_attempt.wrong_count,
      'pass_threshold', v_attempt.pass_threshold,
      'time_limit_seconds', v_attempt.time_limit_seconds,
      'duration_seconds', coalesce(v_attempt.duration_seconds, 0),
      'passed', coalesce(v_attempt.passed, false),
      'created_at', v_attempt.created_at,
      'completed_at', v_attempt.completed_at,
      'timed_out', p_timed_out
    ),
    'questions', private.build_graded_questions_json(v_q_ids),
    'selected_option_ids', v_selected_map
  );
end;
$$;

revoke execute on function private.finalize_attempt_internal(uuid, boolean) from public, anon, authenticated;

-- ============================================================================
-- 5. JAMOAT RPC FUNKSIYALARI (KLIENT UCHUN XAVFSIZ API)
-- ============================================================================

-- 5.1 Yangi test yoki imtihon sessiyasini boshlash (javob kalitisiz savollar qaytaradi)
create or replace function public.start_test_session(
  p_mode text,
  p_filter_type text default 'mixed',
  p_exam_subtype text default null,
  p_category_id uuid default null,
  p_difficulty text default 'all',
  p_question_count integer default null,
  p_time_limit_minutes integer default null,
  p_question_ids uuid[] default null,
  p_title text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_client_id text := case when (select auth.uid()) is null then (select private.request_client_id()) else null end;
  v_settings public.exam_settings%rowtype;
  v_guest_exams integer := 0;
  v_guest_answered integer := 0;
  v_remaining_guest_questions integer := 20;
  v_mode text := case when p_mode = 'learning' then 'learning' else 'exam' end;
  v_exam_subtype text;
  v_difficulty text := case when p_difficulty in ('easy', 'medium', 'hard') then p_difficulty else 'all' end;
  v_target_limit integer;
  v_q_ids uuid[];
  v_actual_count integer;
  v_time_limit_seconds integer := null;
  v_pass_threshold integer;
  v_expires_at timestamptz := null;
  v_attempt public.test_attempts%rowtype;
  v_old_attempt record;
  v_title text;
begin
  if v_uid is null and v_client_id is null then
    raise exception 'Foydalanuvchi yoki mehmon identifikatori topilmadi';
  end if;

  select * into v_settings
  from public.exam_settings
  where id = 1;

  if not found then
    v_settings.question_count := 20;
    v_settings.time_limit_minutes := 25;
    v_settings.pass_threshold := 18;
    v_settings.guest_question_limit := 20;
    v_settings.guest_exam_limit := 1;
  end if;

  -- Avvalgi faol ('boshlandi') sessiyalarni tartibga solamiz
  for v_old_attempt in
    select id, mode, expires_at, created_at
    from public.test_attempts
    where status = 'boshlandi'
      and (
        (v_uid is not null and user_id = v_uid)
        or (v_uid is null and user_id is null and client_id = v_client_id)
      )
  loop
    if v_old_attempt.mode = 'exam' and v_old_attempt.expires_at is not null and v_old_attempt.expires_at <= now() then
      perform private.finalize_attempt_internal(v_old_attempt.id, true);
    else
      delete from public.attempt_answers where attempt_id = v_old_attempt.id;
      update public.test_attempts
      set
        status = 'tugallanmagan',
        duration_seconds = greatest(1, extract(epoch from (now() - v_old_attempt.created_at))::integer),
        passed = null,
        completed_at = now()
      where id = v_old_attempt.id;
    end if;
  end loop;

  -- Mehmon cheklovini serverda tekshiramiz
  if v_uid is null then
    select count(*)
    into v_guest_exams
    from public.test_attempts
    where user_id is null
      and client_id = v_client_id
      and mode = 'exam'
      and status = 'yakunlandi';

    select count(*)
    into v_guest_answered
    from public.attempt_answers aa
    join public.test_attempts ta on ta.id = aa.attempt_id
    where ta.user_id is null
      and ta.client_id = v_client_id
      and ta.status = 'yakunlandi';

    if v_settings.guest_exam_limit > 0 and v_guest_exams >= v_settings.guest_exam_limit then
      return jsonb_build_object(
        'status', 'limit_reached',
        'reason', 'exam'
      );
    end if;

    if v_guest_answered >= v_settings.guest_question_limit then
      return jsonb_build_object(
        'status', 'limit_reached',
        'reason', 'questions'
      );
    end if;

    v_remaining_guest_questions := greatest(1, v_settings.guest_question_limit - v_guest_answered);
  end if;

  if v_mode = 'exam' then
    v_exam_subtype := case when p_exam_subtype = 'custom' then 'custom' else 'official' end;
  else
    v_exam_subtype := null;
  end if;

  -- Savollar soni limitini aniqlaymiz
  if v_mode = 'exam' and v_exam_subtype = 'official' then
    v_target_limit := v_settings.question_count;
  elsif p_question_count is not null and p_question_count > 0 then
    v_target_limit := least(100, greatest(1, p_question_count));
  else
    v_target_limit := 100;
  end if;

  if v_uid is null then
    if v_mode = 'exam' then
      v_target_limit := least(v_target_limit, v_settings.guest_question_limit);
    else
      v_target_limit := least(v_target_limit, v_remaining_guest_questions);
    end if;
  end if;

  -- Savollarni filtr bo'yicha tanlaymiz
  if p_question_ids is not null and coalesce(array_length(p_question_ids, 1), 0) > 0 then
    select coalesce(array_agg(q.id order by ord.pos), '{}'::uuid[])
    into v_q_ids
    from (
      select q_id, pos
      from unnest(p_question_ids) with ordinality as u(q_id, pos)
      limit v_target_limit
    ) ord
    join public.questions q on q.id = ord.q_id;
  elsif p_filter_type = 'mistakes' then
    with latest_answers as (
      select distinct on (aa.question_id)
        aa.question_id,
        aa.is_correct
      from public.attempt_answers aa
      join public.test_attempts ta on ta.id = aa.attempt_id
      where ta.status = 'yakunlandi'
        and (
          (v_uid is not null and ta.user_id = v_uid)
          or (v_uid is null and ta.user_id is null and ta.client_id = v_client_id)
        )
      order by aa.question_id, aa.answered_at desc
    ),
    filtered as (
      select q.id, q.order_index
      from latest_answers la
      join public.questions q on q.id = la.question_id
      where la.is_correct = false
        and (v_difficulty = 'all' or q.difficulty = v_difficulty)
      order by case when v_mode = 'exam' then random() else q.order_index::double precision end
      limit v_target_limit
    )
    select coalesce(array_agg(id), '{}'::uuid[]) into v_q_ids from filtered;
  elsif p_filter_type = 'saved' then
    with filtered as (
      select q.id, sq.created_at
      from public.saved_questions sq
      join public.questions q on q.id = sq.question_id
      where (
        (v_uid is not null and sq.user_id = v_uid)
        or (v_uid is null and sq.user_id is null and sq.client_id = v_client_id)
      )
      and (v_difficulty = 'all' or q.difficulty = v_difficulty)
      order by case when v_mode = 'exam' then random() else extract(epoch from sq.created_at) * -1 end
      limit v_target_limit
    )
    select coalesce(array_agg(id), '{}'::uuid[]) into v_q_ids from filtered;
  else
    with filtered as (
      select q.id
      from public.questions q
      where (
        p_filter_type <> 'category'
        or p_category_id is null
        or q.category_id = p_category_id
      )
      and (
        p_filter_type <> 'road_signs'
        or (q.is_road_sign = true and (p_category_id is null or q.category_id = p_category_id))
      )
      and (
        p_filter_type <> 'with_images'
        or (q.image_url is not null or q.illustration_key is not null)
      )
      and (
        p_filter_type <> 'mixed'
        or p_category_id is null
        or q.category_id = p_category_id
      )
      and (v_difficulty = 'all' or q.difficulty = v_difficulty)
      order by case
        when v_mode = 'exam' or p_filter_type = 'mixed' then random()
        else q.order_index::double precision
      end
      limit v_target_limit
    )
    select coalesce(array_agg(id), '{}'::uuid[]) into v_q_ids from filtered;
  end if;

  v_actual_count := coalesce(array_length(v_q_ids, 1), 0);
  if v_actual_count = 0 then
    return jsonb_build_object(
      'status', 'empty',
      'questions', '[]'::jsonb
    );
  end if;

  -- Vaqt limiti va o'tish chegarasini hisoblaymiz
  if v_mode = 'exam' and v_exam_subtype = 'official' then
    v_time_limit_seconds := v_settings.time_limit_minutes * 60;
    if v_actual_count >= v_settings.question_count then
      v_pass_threshold := least(v_actual_count, v_settings.pass_threshold);
    else
      v_pass_threshold := greatest(
        1,
        least(v_actual_count, ceil(v_actual_count::numeric * v_settings.pass_threshold / greatest(1, v_settings.question_count))::integer)
      );
    end if;
  elsif v_mode = 'exam' and v_exam_subtype = 'custom' then
    if p_time_limit_minutes is not null and p_time_limit_minutes > 0 then
      v_time_limit_seconds := least(180, p_time_limit_minutes) * 60;
    end if;
    v_pass_threshold := greatest(1, least(v_actual_count, ceil(v_actual_count * 0.85)::integer));
  else
    v_time_limit_seconds := null;
    v_pass_threshold := greatest(1, least(v_actual_count, ceil(v_actual_count * 0.75)::integer));
  end if;

  if v_time_limit_seconds is not null then
    v_expires_at := now() + make_interval(secs => v_time_limit_seconds);
  end if;

  v_title := coalesce(
    nullif(trim(p_title), ''),
    case
      when v_mode = 'exam' and v_exam_subtype = 'official' then 'Rasmiy imtihon simulyatori'
      when v_mode = 'exam' and v_exam_subtype = 'custom' then 'Erkin imtihon'
      else 'O''rganish testi'
    end
  );

  insert into public.test_attempts (
    user_id,
    client_id,
    mode,
    exam_subtype,
    status,
    filter_type,
    category_id,
    difficulty_filter,
    title,
    question_ids,
    total_questions,
    correct_count,
    wrong_count,
    time_limit_seconds,
    pass_threshold,
    expires_at,
    current_index,
    answers
  )
  values (
    v_uid,
    v_client_id,
    v_mode,
    v_exam_subtype,
    'boshlandi',
    coalesce(p_filter_type, 'mixed'),
    p_category_id,
    v_difficulty,
    v_title,
    v_q_ids,
    v_actual_count,
    0,
    0,
    v_time_limit_seconds,
    v_pass_threshold,
    v_expires_at,
    0,
    '[]'::jsonb
  )
  returning * into v_attempt;

  return jsonb_build_object(
    'status', 'started',
    'attempt', jsonb_build_object(
      'id', v_attempt.id,
      'mode', v_attempt.mode,
      'exam_subtype', v_attempt.exam_subtype,
      'filter_type', v_attempt.filter_type,
      'category_id', v_attempt.category_id,
      'difficulty_filter', v_attempt.difficulty_filter,
      'title', v_attempt.title,
      'status', v_attempt.status,
      'total_questions', v_attempt.total_questions,
      'time_limit_seconds', v_attempt.time_limit_seconds,
      'pass_threshold', v_attempt.pass_threshold,
      'created_at', v_attempt.created_at,
      'expires_at', v_attempt.expires_at,
      'remaining_seconds', case
        when v_attempt.expires_at is not null
        then greatest(0, floor(extract(epoch from (v_attempt.expires_at - now())))::integer)
        else null
      end,
      'elapsed_seconds', 0,
      'current_index', v_attempt.current_index
    ),
    'questions', private.build_safe_questions_json(v_q_ids),
    'answers', '{}'::jsonb,
    'feedback', '{}'::jsonb
  );
end;
$$;

revoke execute on function public.start_test_session(text, text, text, uuid, text, integer, integer, uuid[], text) from public;
grant execute on function public.start_test_session(text, text, text, uuid, text, integer, integer, uuid[], text) to anon, authenticated;

-- 5.2 Faol sessiyani tiklash (uzilishdan davom ettirish / vaqt o'tgan bo'lsa yakunlash)
create or replace function public.get_active_test_session(
  p_attempt_id uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_client_id text := case when (select auth.uid()) is null then (select private.request_client_id()) else null end;
  v_attempt public.test_attempts%rowtype;
  v_answers jsonb := '{}'::jsonb;
  v_feedback jsonb := '{}'::jsonb;
begin
  if v_uid is null and v_client_id is null then
    return jsonb_build_object('status', 'none');
  end if;

  if p_attempt_id is not null then
    select * into v_attempt
    from public.test_attempts
    where id = p_attempt_id
      and status = 'boshlandi'
      and private.session_owner_matches(user_id, client_id);
  else
    select * into v_attempt
    from public.test_attempts
    where status = 'boshlandi'
      and (
        (v_uid is not null and user_id = v_uid)
        or (v_uid is null and user_id is null and client_id = v_client_id)
      )
    order by created_at desc
    limit 1;
  end if;

  if not found then
    return jsonb_build_object('status', 'none');
  end if;

  -- Imtihon vaqti allaqachon tugagan bo'lsa, serverda avtomatik yakunlaymiz
  if v_attempt.mode = 'exam' and v_attempt.expires_at is not null and v_attempt.expires_at <= now() then
    return jsonb_build_object(
      'status', 'expired_finished',
      'result', private.finalize_attempt_internal(v_attempt.id, true)
    );
  end if;

  select coalesce(
    jsonb_object_agg(aa.question_id::text, aa.selected_option_id::text)
      filter (where aa.selected_option_id is not null),
    '{}'::jsonb
  )
  into v_answers
  from public.attempt_answers aa
  where aa.attempt_id = v_attempt.id;

  -- Faqat o'rganish rejimida oldin javob berilgan savollarning izohlarini qaytaramiz
  if v_attempt.mode = 'learning' then
    select coalesce(
      jsonb_object_agg(
        aa.question_id::text,
        jsonb_build_object(
          'is_correct', aa.is_correct,
          'correct_option_id', (
            select qo.id from public.question_options qo
            where qo.question_id = aa.question_id and qo.is_correct = true
            limit 1
          ),
          'explanation_text', q.explanation_text,
          'rule_reference', q.rule_reference
        )
      ),
      '{}'::jsonb
    )
    into v_feedback
    from public.attempt_answers aa
    join public.questions q on q.id = aa.question_id
    where aa.attempt_id = v_attempt.id
      and aa.selected_option_id is not null;
  end if;

  return jsonb_build_object(
    'status', 'active',
    'attempt', jsonb_build_object(
      'id', v_attempt.id,
      'mode', v_attempt.mode,
      'exam_subtype', v_attempt.exam_subtype,
      'filter_type', v_attempt.filter_type,
      'category_id', v_attempt.category_id,
      'difficulty_filter', v_attempt.difficulty_filter,
      'title', v_attempt.title,
      'status', v_attempt.status,
      'total_questions', v_attempt.total_questions,
      'time_limit_seconds', v_attempt.time_limit_seconds,
      'pass_threshold', v_attempt.pass_threshold,
      'created_at', v_attempt.created_at,
      'expires_at', v_attempt.expires_at,
      'remaining_seconds', case
        when v_attempt.expires_at is not null
        then greatest(0, floor(extract(epoch from (v_attempt.expires_at - now())))::integer)
        else null
      end,
      'elapsed_seconds', greatest(0, floor(extract(epoch from (now() - v_attempt.created_at)))::integer),
      'current_index', v_attempt.current_index
    ),
    'questions', private.build_safe_questions_json(v_attempt.question_ids),
    'answers', v_answers,
    'feedback', v_feedback
  );
end;
$$;

revoke execute on function public.get_active_test_session(uuid) from public;
grant execute on function public.get_active_test_session(uuid) to anon, authenticated;

-- 5.3 Savolga javob berish (imtihonda kalit qaytarilmaydi; o'rganishda darhol tekshiriladi)
create or replace function public.submit_session_answer(
  p_attempt_id uuid,
  p_question_id uuid,
  p_selected_option_id uuid,
  p_current_index integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempt public.test_attempts%rowtype;
  v_option public.question_options%rowtype;
  v_question public.questions%rowtype;
  v_existing public.attempt_answers%rowtype;
  v_correct_option_id uuid;
begin
  select * into v_attempt
  from public.test_attempts
  where id = p_attempt_id
  for update;

  if not found or not private.session_owner_matches(v_attempt.user_id, v_attempt.client_id) then
    raise exception 'Test sessiyasi topilmadi yoki ruxsat yo''q';
  end if;

  if v_attempt.status <> 'boshlandi' then
    return jsonb_build_object(
      'status', 'already_closed',
      'attempt_status', v_attempt.status
    );
  end if;

  -- Imtihon vaqti o'tib ketgan bo'lsa avtomatik yakunlaymiz
  if v_attempt.mode = 'exam' and v_attempt.expires_at is not null and v_attempt.expires_at <= now() then
    return jsonb_build_object(
      'status', 'expired_finished',
      'result', private.finalize_attempt_internal(v_attempt.id, true)
    );
  end if;

  if not (p_question_id = any(v_attempt.question_ids)) then
    raise exception 'Bu savol joriy sessiyaga tegishli emas';
  end if;

  select * into v_option
  from public.question_options
  where id = p_selected_option_id
    and question_id = p_question_id;

  if not found then
    raise exception 'Tanlangan javob varianti topilmadi';
  end if;

  if p_current_index is not null and p_current_index >= 0 then
    update public.test_attempts
    set current_index = least(greatest(0, p_current_index), greatest(0, v_attempt.total_questions - 1))
    where id = p_attempt_id;
  end if;

  if v_attempt.mode = 'learning' then
    -- O'rganish rejimida bir marta belgilangach qayta o'zgartirilmaydi
    select * into v_existing
    from public.attempt_answers
    where attempt_id = p_attempt_id
      and question_id = p_question_id;

    if not found then
      insert into public.attempt_answers (
        attempt_id,
        question_id,
        selected_option_id,
        is_correct,
        user_id,
        client_id,
        answered_at
      )
      values (
        p_attempt_id,
        p_question_id,
        p_selected_option_id,
        v_option.is_correct,
        v_attempt.user_id,
        v_attempt.client_id,
        now()
      )
      returning * into v_existing;
    end if;

    select * into v_question from public.questions where id = p_question_id;
    select id into v_correct_option_id
    from public.question_options
    where question_id = p_question_id and is_correct = true
    limit 1;

    return jsonb_build_object(
      'status', 'saved',
      'mode', 'learning',
      'selected_option_id', v_existing.selected_option_id,
      'feedback', jsonb_build_object(
        'is_correct', v_existing.is_correct,
        'correct_option_id', v_correct_option_id,
        'explanation_text', v_question.explanation_text,
        'rule_reference', v_question.rule_reference
      )
    );
  else
    -- Imtihon rejimida is_correct hali baholanmaydi (false placeholder), faqat tanlov saqlanadi
    insert into public.attempt_answers (
      attempt_id,
      question_id,
      selected_option_id,
      is_correct,
      user_id,
      client_id,
      answered_at
    )
    values (
      p_attempt_id,
      p_question_id,
      p_selected_option_id,
      false,
      v_attempt.user_id,
      v_attempt.client_id,
      now()
    )
    on conflict (attempt_id, question_id) do update set
      selected_option_id = excluded.selected_option_id,
      answered_at = now();

    return jsonb_build_object(
      'status', 'saved',
      'mode', 'exam',
      'selected_option_id', p_selected_option_id
    );
  end if;
end;
$$;

revoke execute on function public.submit_session_answer(uuid, uuid, uuid, integer) from public;
grant execute on function public.submit_session_answer(uuid, uuid, uuid, integer) to anon, authenticated;

-- 5.4 Joriy savol indeksini saqlash (uzilishdan aynan o'sha savoldan davom etish uchun)
create or replace function public.update_session_progress(
  p_attempt_id uuid,
  p_current_index integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempt public.test_attempts%rowtype;
begin
  select * into v_attempt
  from public.test_attempts
  where id = p_attempt_id;

  if not found or v_attempt.status <> 'boshlandi' then
    return;
  end if;

  if not private.session_owner_matches(v_attempt.user_id, v_attempt.client_id) then
    return;
  end if;

  update public.test_attempts
  set current_index = least(greatest(0, coalesce(p_current_index, 0)), greatest(0, v_attempt.total_questions - 1))
  where id = p_attempt_id;
end;
$$;

revoke execute on function public.update_session_progress(uuid, integer) from public;
grant execute on function public.update_session_progress(uuid, integer) to anon, authenticated;

-- 5.5 Testni yakunlash (serverda baholaydi va natija + izohlarni ochadi)
create or replace function public.finish_test_session(
  p_attempt_id uuid,
  p_timed_out boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempt public.test_attempts%rowtype;
  v_timed_out boolean;
begin
  select * into v_attempt
  from public.test_attempts
  where id = p_attempt_id;

  if not found or not private.session_owner_matches(v_attempt.user_id, v_attempt.client_id) then
    raise exception 'Test sessiyasi topilmadi yoki ruxsat yo''q';
  end if;

  v_timed_out := p_timed_out or (
    v_attempt.mode = 'exam'
    and v_attempt.expires_at is not null
    and v_attempt.expires_at <= now()
  );

  return private.finalize_attempt_internal(p_attempt_id, v_timed_out);
end;
$$;

revoke execute on function public.finish_test_session(uuid, boolean) from public;
grant execute on function public.finish_test_session(uuid, boolean) to anon, authenticated;

-- 5.6 Testni chala bekor qilish ('tugallanmagan' holati — umumiy foizga ta'sir qilmaydi)
create or replace function public.abandon_test_session(
  p_attempt_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempt public.test_attempts%rowtype;
  v_duration integer;
  v_saved_answers jsonb;
begin
  select * into v_attempt
  from public.test_attempts
  where id = p_attempt_id
  for update;

  if not found or not private.session_owner_matches(v_attempt.user_id, v_attempt.client_id) then
    raise exception 'Test sessiyasi topilmadi yoki ruxsat yo''q';
  end if;

  if v_attempt.status <> 'boshlandi' then
    return jsonb_build_object('status', v_attempt.status);
  end if;

  -- Agar imtihon vaqti allaqachon tugagan bo'lsa, qoidaga ko'ra yakunlanadi
  if v_attempt.mode = 'exam' and v_attempt.expires_at is not null and v_attempt.expires_at <= now() then
    return jsonb_build_object(
      'status', 'expired_finished',
      'result', private.finalize_attempt_internal(v_attempt.id, true)
    );
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'question_id', aa.question_id,
        'selected_option_id', coalesce(aa.selected_option_id::text, '')
      )
    ),
    '[]'::jsonb
  )
  into v_saved_answers
  from public.attempt_answers aa
  where aa.attempt_id = p_attempt_id;

  -- Tugallanmagan urinish javoblari umumiy foiz va xatolar ro'yxatiga kirmasligi uchun o'chiriladi
  delete from public.attempt_answers where attempt_id = p_attempt_id;

  v_duration := greatest(1, extract(epoch from (now() - v_attempt.created_at))::integer);

  update public.test_attempts
  set
    status = 'tugallanmagan',
    correct_count = 0,
    wrong_count = 0,
    duration_seconds = v_duration,
    passed = null,
    completed_at = now(),
    answers = v_saved_answers
  where id = p_attempt_id;

  return jsonb_build_object(
    'status', 'tugallanmagan',
    'attempt_id', p_attempt_id
  );
end;
$$;

revoke execute on function public.abandon_test_session(uuid) from public;
grant execute on function public.abandon_test_session(uuid) to anon, authenticated;

-- 5.7 Yakunlangan urinish tahlilini olish (Tarix bo'limidan ochish uchun)
create or replace function public.get_attempt_review(
  p_attempt_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_attempt public.test_attempts%rowtype;
begin
  select * into v_attempt
  from public.test_attempts
  where id = p_attempt_id;

  if not found then
    raise exception 'Urinish topilmadi';
  end if;

  if not (private.session_owner_matches(v_attempt.user_id, v_attempt.client_id) or private.is_admin()) then
    raise exception 'Ushbu urinishni ko''rishga ruxsat yo''q';
  end if;

  if v_attempt.status = 'boshlandi' then
    raise exception 'Test hali yakunlanmagan';
  end if;

  return private.finalize_attempt_internal(p_attempt_id, false);
end;
$$;

revoke execute on function public.get_attempt_review(uuid) from public;
grant execute on function public.get_attempt_review(uuid) to anon, authenticated;

-- 5.8 Savoldagi xato haqida shikoyat yuborish (question_reports)
create or replace function public.submit_question_report(
  p_question_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_client_id text := case when (select auth.uid()) is null then (select private.request_client_id()) else null end;
  v_clean_reason text := trim(coalesce(p_reason, ''));
  v_report_id uuid;
begin
  if v_uid is null and v_client_id is null then
    raise exception 'Shikoyat yuborish uchun sessiya identifikatori topilmadi';
  end if;

  if length(v_clean_reason) < 5 then
    raise exception 'Iltimos, xato haqida kamida 5 ta belgi yozing';
  end if;

  if length(v_clean_reason) > 600 then
    v_clean_reason := left(v_clean_reason, 600);
  end if;

  if not exists (select 1 from public.questions where id = p_question_id) then
    raise exception 'Savol topilmadi';
  end if;

  insert into public.question_reports (question_id, user_id, client_id, reason, status)
  values (p_question_id, v_uid, v_client_id, v_clean_reason, 'open')
  returning id into v_report_id;

  return jsonb_build_object(
    'id', v_report_id,
    'status', 'open'
  );
end;
$$;

revoke execute on function public.submit_question_report(uuid, text) from public;
grant execute on function public.submit_question_report(uuid, text) to anon, authenticated;
