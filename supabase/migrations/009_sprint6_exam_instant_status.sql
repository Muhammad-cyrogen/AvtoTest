-- SPRINT 6 — imtihon rejimida savol belgilanganda serverda darhol tekshirish (yashil/qizil indikator)
-- Avto Akademiya · O'zbekiston YHQ o'quv simulyatori
-- Izoh: question_options.is_correct ustuni hali ham klientdan yopiq qoladi;
-- imtihonda har bir savol bir marta belgilanadi va server faqat is_correct (true/false) qaytaradi.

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
  v_exam_results jsonb := '{}'::jsonb;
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
  else
    -- Imtihon rejimida allaqachon belgilangan savollarning to'g'ri/noto'g'ri holati (yashil/qizil indikator uchun)
    select coalesce(
      jsonb_object_agg(aa.question_id::text, aa.is_correct)
        filter (where aa.selected_option_id is not null),
      '{}'::jsonb
    )
    into v_exam_results
    from public.attempt_answers aa
    where aa.attempt_id = v_attempt.id;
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
    'feedback', v_feedback,
    'exam_results', v_exam_results
  );
end;
$$;

revoke execute on function public.get_active_test_session(uuid) from public;
grant execute on function public.get_active_test_session(uuid) to anon, authenticated;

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

  -- Har ikki rejimda ham savol bir marta belgilangach qulflanadi (to'g'ri/noto'g'ri natija ko'ringach almashtirib bo'lmaydi)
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

  if v_attempt.mode = 'learning' then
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
    -- Imtihon rejimida: faqat tanlangan javob to'g'ri/noto'g'riligi (is_correct) qaytariladi;
    -- to'g'ri variant va batafsil YHQ izohi test yakunida ochiladi.
    return jsonb_build_object(
      'status', 'saved',
      'mode', 'exam',
      'selected_option_id', v_existing.selected_option_id,
      'is_correct', v_existing.is_correct
    );
  end if;
end;
$$;

revoke execute on function public.submit_session_answer(uuid, uuid, uuid, integer) from public;
grant execute on function public.submit_session_answer(uuid, uuid, uuid, integer) to anon, authenticated;
