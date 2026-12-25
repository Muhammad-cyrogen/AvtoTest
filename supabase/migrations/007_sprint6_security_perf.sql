-- SPRINT 6 — ishga-tushirish: yakuniy xavfsizlik (defense-in-depth) va unumdorlik indekslari
-- Avto Akademiya · O'zbekiston YHQ o'quv simulyatori

-- ============================================================================
-- 1. PERFORMANCE ADVISOR: QOPLANMAGAN FOREIGN KEY INDEKSLARI
-- ============================================================================

create index if not exists idx_attempt_answers_selected_option_id
  on public.attempt_answers (selected_option_id);

create index if not exists idx_saved_questions_question_id
  on public.saved_questions (question_id);

create index if not exists idx_test_attempts_category_id
  on public.test_attempts (category_id);

-- ============================================================================
-- 2. XAVFSIZLIK (DEFENSE-IN-DEPTH): ANON YOZISH RUXSATLARINI OLIB TASHLASH
-- ============================================================================

-- Kontent va profil jadvallariga anon roli hatto RLS'gacha yetmasdan yoza olmasligi uchun:
revoke insert, update, delete on public.questions from anon;
revoke insert, update, delete on public.question_options from anon;
revoke insert, update, delete on public.categories from anon;
revoke insert, update, delete on public.exam_settings from anon;
revoke insert, update, delete on public.profiles from anon;

-- To'g'ri javob kaliti ustuni (is_correct) anon va authenticated uchun qat'iy yopiq qolishini kafolatlash
revoke select on public.question_options from anon, authenticated;
grant select (id, question_id, option_label, option_text, option_text_ru)
  on public.question_options to anon, authenticated;
