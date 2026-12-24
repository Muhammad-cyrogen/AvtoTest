-- SPRINT 5 — admin: admin panel RPC funksiyalari, savollar/kategoriyalar CRUD,
-- ommaviy import, shikoyatlar boshqaruvi, imtihon sozlamalari va umumiy statistika.
-- Avto Akademiya · O'zbekiston YHQ o'quv simulyatori

-- ============================================================================
-- 1. STATISTIKA VA SHIKOYATLAR UCHUN QO'SHIMCHA INDEKSLAR
-- ============================================================================

create index if not exists idx_test_attempts_created_at
  on public.test_attempts (created_at desc);

create index if not exists idx_question_reports_question_id
  on public.question_reports (question_id);

-- ============================================================================
-- 2. ADMIN UMUMIY STATISTIKA RPC
-- ============================================================================

create or replace function public.admin_get_dashboard_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today_start timestamptz;
  v_total_questions integer;
  v_total_categories integer;
  v_total_users integer;
  v_today_attempts integer;
  v_open_reports integer;
  v_total_reports integer;
begin
  if not private.is_admin() then
    raise exception 'Faqat administratorlar uchun ruxsat berilgan';
  end if;

  v_today_start := date_trunc('day', now() at time zone 'Asia/Tashkent') at time zone 'Asia/Tashkent';

  select count(*)::integer into v_total_questions from public.questions;
  select count(*)::integer into v_total_categories from public.categories;
  select count(*)::integer into v_total_users from public.profiles;
  select count(*)::integer into v_today_attempts
  from public.test_attempts
  where created_at >= v_today_start;
  select count(*)::integer into v_open_reports
  from public.question_reports
  where status = 'open';
  select count(*)::integer into v_total_reports from public.question_reports;

  return jsonb_build_object(
    'total_questions', v_total_questions,
    'total_categories', v_total_categories,
    'total_users', v_total_users,
    'today_attempts', v_today_attempts,
    'open_reports', v_open_reports,
    'total_reports', v_total_reports
  );
end;
$$;

revoke execute on function public.admin_get_dashboard_stats() from public, anon;
grant execute on function public.admin_get_dashboard_stats() to authenticated;

-- ============================================================================
-- 3. ADMIN SAVOLLAR RO'YXATI (is_correct VA RU TARJIMALARI BILAN)
-- ============================================================================

create or replace function public.admin_list_questions()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Faqat administratorlar uchun ruxsat berilgan';
  end if;

  return coalesce(
    (
      select jsonb_agg(
        jsonb_build_object(
          'id', q.id,
          'order_index', q.order_index,
          'category_id', q.category_id,
          'topic_title', q.topic_title,
          'question_text', q.question_text,
          'question_text_ru', q.question_text_ru,
          'explanation_text', q.explanation_text,
          'explanation_text_ru', q.explanation_text_ru,
          'rule_reference', q.rule_reference,
          'illustration_key', q.illustration_key,
          'image_url', q.image_url,
          'is_road_sign', q.is_road_sign,
          'difficulty', q.difficulty,
          'created_at', q.created_at,
          'updated_at', q.updated_at,
          'options', coalesce(
            (
              select jsonb_agg(
                jsonb_build_object(
                  'id', qo.id,
                  'question_id', qo.question_id,
                  'option_label', qo.option_label,
                  'option_text', qo.option_text,
                  'option_text_ru', qo.option_text_ru,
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
        order by q.order_index asc, q.created_at asc
      )
      from public.questions q
    ),
    '[]'::jsonb
  );
end;
$$;

revoke execute on function public.admin_list_questions() from public, anon;
grant execute on function public.admin_list_questions() to authenticated;

-- ============================================================================
-- 4. ADMIN SAVOL QO'SHISH / TAHRIRLASH (ATOMAR) VA O'CHIRISH
-- ============================================================================

create or replace function public.admin_save_question(
  p_id uuid default null,
  p_category_id uuid default null,
  p_topic_title text default '',
  p_question_text text default '',
  p_question_text_ru text default null,
  p_explanation_text text default '',
  p_explanation_text_ru text default null,
  p_rule_reference text default '',
  p_image_url text default null,
  p_is_road_sign boolean default false,
  p_difficulty text default 'medium',
  p_options jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_question_id uuid;
  v_order_index integer;
  v_topic_title text;
  v_cat_title text;
  v_cat_kind text;
  v_clean_q text := trim(coalesce(p_question_text, ''));
  v_clean_exp text := trim(coalesce(p_explanation_text, ''));
  v_clean_rule text := trim(coalesce(p_rule_reference, ''));
  v_clean_q_ru text := nullif(trim(coalesce(p_question_text_ru, '')), '');
  v_clean_exp_ru text := nullif(trim(coalesce(p_explanation_text_ru, '')), '');
  v_clean_img text := nullif(trim(coalesce(p_image_url, '')), '');
  v_difficulty text := case when p_difficulty in ('easy', 'medium', 'hard') then p_difficulty else 'medium' end;
  v_is_road_sign boolean := coalesce(p_is_road_sign, false);
  v_opt jsonb;
  v_label text;
  v_opt_text text;
  v_opt_text_ru text;
  v_opt_correct boolean;
  v_valid_count integer := 0;
  v_correct_count integer := 0;
  v_used_labels text[] := '{}'::text[];
  v_saved jsonb;
begin
  if not private.is_admin() then
    raise exception 'Faqat administratorlar uchun ruxsat berilgan';
  end if;

  if length(v_clean_q) < 5 then
    raise exception 'Savol matni kamida 5 ta belgidan iborat bo''lishi kerak';
  end if;

  if length(v_clean_exp) < 5 then
    raise exception 'YHQ qoida izohi kamida 5 ta belgidan iborat bo''lishi kerak';
  end if;

  if v_clean_rule = '' then
    v_clean_rule := 'O''zbekiston YHQ';
  end if;

  if p_options is null or jsonb_typeof(p_options) <> 'array' then
    raise exception 'Javob variantlari ro''yxati noto''g''ri';
  end if;

  -- Variantlarni tekshirish
  for v_opt in select * from jsonb_array_elements(p_options) loop
    v_label := upper(trim(coalesce(v_opt ->> 'option_label', '')));
    v_opt_text := trim(coalesce(v_opt ->> 'option_text', ''));
    v_opt_correct := coalesce((v_opt ->> 'is_correct')::boolean, false);

    if v_label not in ('A', 'B', 'C', 'D') then
      raise exception 'Javob varianti harfi faqat A, B, C yoki D bo''lishi kerak';
    end if;

    if v_label = any(v_used_labels) then
      raise exception 'Takroriy javob varianti harfi: %', v_label;
    end if;

    if v_opt_text = '' then
      raise exception '% varianti matni bo''sh bo''lmasligi kerak', v_label;
    end if;

    v_used_labels := array_append(v_used_labels, v_label);
    v_valid_count := v_valid_count + 1;
    if v_opt_correct then
      v_correct_count := v_correct_count + 1;
    end if;
  end loop;

  if v_valid_count < 2 or v_valid_count > 4 then
    raise exception 'Savolda 2 tadan 4 tagacha javob varianti bo''lishi kerak';
  end if;

  if v_correct_count <> 1 then
    raise exception 'Aynan bitta to''g''ri javob varianti belgilanishi shart';
  end if;

  -- Kategoriya nomini aniqlash
  if p_category_id is not null then
    select c.title, c.kind into v_cat_title, v_cat_kind
    from public.categories c
    where c.id = p_category_id;

    if not found then
      raise exception 'Tanlangan kategoriya topilmadi';
    end if;

    if v_cat_kind = 'road_sign' then
      v_is_road_sign := true;
    end if;
  end if;

  v_topic_title := coalesce(
    nullif(trim(coalesce(p_topic_title, '')), ''),
    v_cat_title,
    'Umumiy YHQ'
  );

  if p_id is null then
    perform pg_advisory_xact_lock(9845123);
    select coalesce(max(order_index), 0) + 1 into v_order_index from public.questions;

    insert into public.questions (
      order_index,
      category_id,
      topic_title,
      question_text,
      question_text_ru,
      explanation_text,
      explanation_text_ru,
      rule_reference,
      image_url,
      is_road_sign,
      difficulty,
      updated_at
    )
    values (
      v_order_index,
      p_category_id,
      v_topic_title,
      v_clean_q,
      v_clean_q_ru,
      v_clean_exp,
      v_clean_exp_ru,
      v_clean_rule,
      v_clean_img,
      v_is_road_sign,
      v_difficulty,
      now()
    )
    returning id into v_question_id;
  else
    update public.questions
    set
      category_id = p_category_id,
      topic_title = v_topic_title,
      question_text = v_clean_q,
      question_text_ru = v_clean_q_ru,
      explanation_text = v_clean_exp,
      explanation_text_ru = v_clean_exp_ru,
      rule_reference = v_clean_rule,
      image_url = v_clean_img,
      is_road_sign = v_is_road_sign,
      difficulty = v_difficulty,
      updated_at = now()
    where id = p_id
    returning id into v_question_id;

    if not found then
      raise exception 'Tahrirlanayotgan savol topilmadi';
    end if;
  end if;

  -- Variantlarni upsert qilish va ortiqcha harflarni o'chirish
  for v_opt in select * from jsonb_array_elements(p_options) loop
    v_label := upper(trim(v_opt ->> 'option_label'));
    v_opt_text := trim(v_opt ->> 'option_text');
    v_opt_text_ru := nullif(trim(coalesce(v_opt ->> 'option_text_ru', '')), '');
    v_opt_correct := coalesce((v_opt ->> 'is_correct')::boolean, false);

    insert into public.question_options (
      question_id,
      option_label,
      option_text,
      option_text_ru,
      is_correct
    )
    values (
      v_question_id,
      v_label,
      v_opt_text,
      v_opt_text_ru,
      v_opt_correct
    )
    on conflict (question_id, option_label) do update set
      option_text = excluded.option_text,
      option_text_ru = excluded.option_text_ru,
      is_correct = excluded.is_correct;
  end loop;

  delete from public.question_options
  where question_id = v_question_id
    and not (option_label = any(v_used_labels));

  select jsonb_build_object(
    'id', q.id,
    'order_index', q.order_index,
    'category_id', q.category_id,
    'topic_title', q.topic_title,
    'question_text', q.question_text,
    'question_text_ru', q.question_text_ru,
    'explanation_text', q.explanation_text,
    'explanation_text_ru', q.explanation_text_ru,
    'rule_reference', q.rule_reference,
    'illustration_key', q.illustration_key,
    'image_url', q.image_url,
    'is_road_sign', q.is_road_sign,
    'difficulty', q.difficulty,
    'created_at', q.created_at,
    'updated_at', q.updated_at,
    'options', coalesce(
      (
        select jsonb_agg(
          jsonb_build_object(
            'id', qo.id,
            'question_id', qo.question_id,
            'option_label', qo.option_label,
            'option_text', qo.option_text,
            'option_text_ru', qo.option_text_ru,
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
  into v_saved
  from public.questions q
  where q.id = v_question_id;

  return v_saved;
end;
$$;

revoke execute on function public.admin_save_question(uuid, uuid, text, text, text, text, text, text, text, boolean, text, jsonb) from public, anon;
grant execute on function public.admin_save_question(uuid, uuid, text, text, text, text, text, text, text, boolean, text, jsonb) to authenticated;

create or replace function public.admin_delete_question(p_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Faqat administratorlar uchun ruxsat berilgan';
  end if;

  delete from public.questions where id = p_id;
  if not found then
    raise exception 'Savol topilmadi';
  end if;

  return jsonb_build_object('deleted', true, 'id', p_id);
end;
$$;

revoke execute on function public.admin_delete_question(uuid) from public, anon;
grant execute on function public.admin_delete_question(uuid) to authenticated;

-- ============================================================================
-- 5. ADMIN EXCEL/CSV OMMAVIY IMPORT RPC
-- ============================================================================

create or replace function public.admin_bulk_import_questions(p_items jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item jsonb;
  v_idx integer := 0;
  v_inserted integer := 0;
  v_skipped_duplicates integer := 0;
  v_failed integer := 0;
  v_errors jsonb := '[]'::jsonb;
  v_next_order integer;
  v_clean_q text;
  v_norm_q text;
  v_clean_exp text;
  v_clean_rule text;
  v_clean_q_ru text;
  v_clean_exp_ru text;
  v_clean_img text;
  v_difficulty text;
  v_is_road_sign boolean;
  v_cat_id uuid;
  v_cat_slug text;
  v_topic_title text;
  v_cat_title text;
  v_cat_kind text;
  v_options jsonb;
  v_opt jsonb;
  v_label text;
  v_opt_text text;
  v_opt_text_ru text;
  v_opt_correct boolean;
  v_valid_opts integer;
  v_correct_opts integer;
  v_used_labels text[];
  v_new_q_id uuid;
  v_err_msg text;
begin
  if not private.is_admin() then
    raise exception 'Faqat administratorlar uchun ruxsat berilgan';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Import qilinadigan ma''lumotlar ro''yxati noto''g''ri';
  end if;

  perform pg_advisory_xact_lock(9845123);
  select coalesce(max(order_index), 0) into v_next_order from public.questions;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_idx := v_idx + 1;
    v_err_msg := null;

    begin
      v_clean_q := trim(coalesce(v_item ->> 'question_text', ''));
      v_norm_q := lower(regexp_replace(v_clean_q, '\s+', ' ', 'g'));
      v_clean_exp := trim(coalesce(v_item ->> 'explanation_text', ''));
      v_clean_rule := coalesce(nullif(trim(coalesce(v_item ->> 'rule_reference', '')), ''), 'O''zbekiston YHQ');
      v_clean_q_ru := nullif(trim(coalesce(v_item ->> 'question_text_ru', '')), '');
      v_clean_exp_ru := nullif(trim(coalesce(v_item ->> 'explanation_text_ru', '')), '');
      v_clean_img := nullif(trim(coalesce(v_item ->> 'image_url', '')), '');
      v_difficulty := case
        when lower(trim(coalesce(v_item ->> 'difficulty', ''))) in ('easy', 'medium', 'hard')
        then lower(trim(v_item ->> 'difficulty'))
        else 'medium'
      end;
      v_is_road_sign := coalesce((v_item ->> 'is_road_sign')::boolean, false);

      if length(v_clean_q) < 5 then
        v_err_msg := 'Savol matni bo''sh yoki juda qisqa';
      elsif length(v_clean_exp) < 5 then
        v_err_msg := 'YHQ qoida izohi bo''sh yoki juda qisqa';
      end if;

      -- Bazadagi takroriy savol tekshiruvi
      if v_err_msg is null and exists (
        select 1
        from public.questions q
        where lower(regexp_replace(trim(q.question_text), '\s+', ' ', 'g')) = v_norm_q
      ) then
        v_skipped_duplicates := v_skipped_duplicates + 1;
        continue;
      end if;

      -- Variantlarni tekshirish
      v_options := v_item -> 'options';
      v_valid_opts := 0;
      v_correct_opts := 0;
      v_used_labels := '{}'::text[];

      if v_err_msg is null then
        if v_options is null or jsonb_typeof(v_options) <> 'array' then
          v_err_msg := 'Javob variantlari topilmadi';
        else
          for v_opt in select * from jsonb_array_elements(v_options) loop
            v_label := upper(trim(coalesce(v_opt ->> 'option_label', '')));
            v_opt_text := trim(coalesce(v_opt ->> 'option_text', ''));
            v_opt_correct := coalesce((v_opt ->> 'is_correct')::boolean, false);

            if v_label not in ('A', 'B', 'C', 'D') or v_label = any(v_used_labels) then
              v_err_msg := 'Javob harflari noto''g''ri (A/B/C/D)';
              exit;
            end if;

            if v_opt_text = '' then
              v_err_msg := v_label || ' varianti bo''sh';
              exit;
            end if;

            v_used_labels := array_append(v_used_labels, v_label);
            v_valid_opts := v_valid_opts + 1;
            if v_opt_correct then
              v_correct_opts := v_correct_opts + 1;
            end if;
          end loop;

          if v_err_msg is null and (v_valid_opts < 2 or v_valid_opts > 4) then
            v_err_msg := 'Kamida 2 ta, ko''pi bilan 4 ta javob varianti bo''lishi kerak';
          elsif v_err_msg is null and v_correct_opts <> 1 then
            v_err_msg := 'Aynan bitta to''g''ri javob belgilanishi kerak';
          end if;
        end if;
      end if;

      if v_err_msg is not null then
        v_failed := v_failed + 1;
        v_errors := v_errors || jsonb_build_array(
          jsonb_build_object('row', v_idx, 'message', v_err_msg)
        );
        continue;
      end if;

      -- Kategoriyani bog'lash (id -> slug -> nom bo'yicha)
      v_cat_id := null;
      v_cat_title := null;
      v_cat_kind := null;
      v_cat_slug := lower(trim(coalesce(v_item ->> 'category_slug', '')));
      v_topic_title := trim(coalesce(v_item ->> 'topic_title', ''));

      if nullif(trim(coalesce(v_item ->> 'category_id', '')), '') is not null then
        select c.id, c.title, c.kind into v_cat_id, v_cat_title, v_cat_kind
        from public.categories c
        where c.id = (v_item ->> 'category_id')::uuid;
      end if;

      if v_cat_id is null and v_cat_slug <> '' then
        select c.id, c.title, c.kind into v_cat_id, v_cat_title, v_cat_kind
        from public.categories c
        where lower(c.slug) = v_cat_slug
           or lower(c.title) = v_cat_slug
        limit 1;
      end if;

      if v_cat_id is null and v_topic_title <> '' then
        select c.id, c.title, c.kind into v_cat_id, v_cat_title, v_cat_kind
        from public.categories c
        where lower(c.title) = lower(v_topic_title)
           or lower(c.slug) = lower(v_topic_title)
        limit 1;
      end if;

      if v_cat_kind = 'road_sign' then
        v_is_road_sign := true;
      end if;

      v_topic_title := coalesce(
        nullif(v_topic_title, ''),
        v_cat_title,
        'Umumiy YHQ'
      );

      v_next_order := v_next_order + 1;

      insert into public.questions (
        order_index,
        category_id,
        topic_title,
        question_text,
        question_text_ru,
        explanation_text,
        explanation_text_ru,
        rule_reference,
        image_url,
        is_road_sign,
        difficulty,
        updated_at
      )
      values (
        v_next_order,
        v_cat_id,
        v_topic_title,
        v_clean_q,
        v_clean_q_ru,
        v_clean_exp,
        v_clean_exp_ru,
        v_clean_rule,
        v_clean_img,
        v_is_road_sign,
        v_difficulty,
        now()
      )
      returning id into v_new_q_id;

      for v_opt in select * from jsonb_array_elements(v_options) loop
        insert into public.question_options (
          question_id,
          option_label,
          option_text,
          option_text_ru,
          is_correct
        )
        values (
          v_new_q_id,
          upper(trim(v_opt ->> 'option_label')),
          trim(v_opt ->> 'option_text'),
          nullif(trim(coalesce(v_opt ->> 'option_text_ru', '')), ''),
          coalesce((v_opt ->> 'is_correct')::boolean, false)
        );
      end loop;

      v_inserted := v_inserted + 1;
    exception when others then
      v_failed := v_failed + 1;
      v_errors := v_errors || jsonb_build_array(
        jsonb_build_object('row', v_idx, 'message', sqlerrm)
      );
    end;
  end loop;

  return jsonb_build_object(
    'inserted_count', v_inserted,
    'skipped_duplicates', v_skipped_duplicates,
    'failed_count', v_failed,
    'errors', v_errors
  );
end;
$$;

revoke execute on function public.admin_bulk_import_questions(jsonb) from public, anon;
grant execute on function public.admin_bulk_import_questions(jsonb) to authenticated;

-- ============================================================================
-- 6. ADMIN SHIKOYATLAR (question_reports) RO'YXATI VA HOLATINI YANGILASH
-- ============================================================================

create or replace function public.admin_list_reports(p_status text default 'all')
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'Faqat administratorlar uchun ruxsat berilgan';
  end if;

  return coalesce(
    (
      select jsonb_agg(
        jsonb_build_object(
          'id', r.id,
          'question_id', r.question_id,
          'user_id', r.user_id,
          'client_id', r.client_id,
          'reason', r.reason,
          'status', r.status,
          'created_at', r.created_at,
          'resolved_at', r.resolved_at,
          'question_order_index', q.order_index,
          'question_topic_title', q.topic_title,
          'question_text', q.question_text,
          'reporter_name', p.full_name,
          'reporter_email', p.email
        )
        order by
          case r.status
            when 'open' then 0
            when 'reviewed' then 1
            when 'resolved' then 2
            else 3
          end,
          r.created_at desc
      )
      from public.question_reports r
      join public.questions q on q.id = r.question_id
      left join public.profiles p on p.id = r.user_id
      where p_status = 'all' or r.status = p_status
    ),
    '[]'::jsonb
  );
end;
$$;

revoke execute on function public.admin_list_reports(text) from public, anon;
grant execute on function public.admin_list_reports(text) to authenticated;

create or replace function public.admin_update_report_status(
  p_report_id uuid,
  p_status text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_updated public.question_reports%rowtype;
begin
  if not private.is_admin() then
    raise exception 'Faqat administratorlar uchun ruxsat berilgan';
  end if;

  if p_status not in ('open', 'reviewed', 'resolved', 'dismissed') then
    raise exception 'Shikoyat holati noto''g''ri';
  end if;

  update public.question_reports
  set
    status = p_status,
    resolved_at = case when p_status in ('resolved', 'dismissed') then now() else null end
  where id = p_report_id
  returning * into v_updated;

  if not found then
    raise exception 'Shikoyat topilmadi';
  end if;

  return jsonb_build_object(
    'id', v_updated.id,
    'status', v_updated.status,
    'resolved_at', v_updated.resolved_at
  );
end;
$$;

revoke execute on function public.admin_update_report_status(uuid, text) from public, anon;
grant execute on function public.admin_update_report_status(uuid, text) to authenticated;

-- ============================================================================
-- 7. ADMIN RASMIY IMTIHON SOZLAMALARINI YANGILASH RPC
-- ============================================================================

create or replace function public.admin_update_exam_settings(
  p_question_count integer,
  p_time_limit_minutes integer,
  p_pass_threshold integer,
  p_guest_question_limit integer,
  p_guest_exam_limit integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_settings public.exam_settings%rowtype;
begin
  if not private.is_admin() then
    raise exception 'Faqat administratorlar uchun ruxsat berilgan';
  end if;

  if p_question_count is null or p_question_count < 1 or p_question_count > 100 then
    raise exception 'Savollar soni 1 dan 100 gacha bo''lishi kerak';
  end if;

  if p_time_limit_minutes is null or p_time_limit_minutes < 1 or p_time_limit_minutes > 180 then
    raise exception 'Vaqt limiti 1 dan 180 daqiqagacha bo''lishi kerak';
  end if;

  if p_pass_threshold is null or p_pass_threshold < 1 or p_pass_threshold > p_question_count then
    raise exception 'O''tish chegarasi 1 dan savollar sonigacha bo''lishi kerak';
  end if;

  if p_guest_question_limit is null or p_guest_question_limit < 1 or p_guest_question_limit > 100 then
    raise exception 'Mehmon savollar limiti 1 dan 100 gacha bo''lishi kerak';
  end if;

  if p_guest_exam_limit is null or p_guest_exam_limit < 0 or p_guest_exam_limit > 20 then
    raise exception 'Mehmon imtihon limiti 0 dan 20 gacha bo''lishi kerak';
  end if;

  insert into public.exam_settings (
    id,
    question_count,
    time_limit_minutes,
    pass_threshold,
    guest_question_limit,
    guest_exam_limit,
    updated_at
  )
  values (
    1,
    p_question_count,
    p_time_limit_minutes,
    p_pass_threshold,
    p_guest_question_limit,
    p_guest_exam_limit,
    now()
  )
  on conflict (id) do update set
    question_count = excluded.question_count,
    time_limit_minutes = excluded.time_limit_minutes,
    pass_threshold = excluded.pass_threshold,
    guest_question_limit = excluded.guest_question_limit,
    guest_exam_limit = excluded.guest_exam_limit,
    updated_at = now()
  returning * into v_settings;

  return jsonb_build_object(
    'question_count', v_settings.question_count,
    'time_limit_minutes', v_settings.time_limit_minutes,
    'pass_threshold', v_settings.pass_threshold,
    'guest_question_limit', v_settings.guest_question_limit,
    'guest_exam_limit', v_settings.guest_exam_limit,
    'updated_at', v_settings.updated_at
  );
end;
$$;

revoke execute on function public.admin_update_exam_settings(integer, integer, integer, integer, integer) from public, anon;
grant execute on function public.admin_update_exam_settings(integer, integer, integer, integer, integer) to authenticated;
