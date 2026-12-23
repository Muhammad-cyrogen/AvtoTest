import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { AttemptAnswerPayload, Question } from '../types/quiz';

const OPTION_ORDER: Record<string, number> = { A: 1, B: 2, C: 3, D: 4 };

export async function fetchSprint1Questions(): Promise<Question[]> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      "Supabase ulanishi sozlanmagan. Loyiha ildizida `.env` faylini yaratib, `VITE_SUPABASE_URL` va `VITE_SUPABASE_ANON_KEY` qiymatlarini kiriting."
    );
  }

  const { data, error } = await supabase
    .from('questions')
    .select(
      `
      id,
      order_index,
      topic_title,
      question_text,
      explanation_text,
      rule_reference,
      illustration_key,
      question_options (
        id,
        question_id,
        option_label,
        option_text,
        is_correct
      )
    `
    )
    .order('order_index', { ascending: true });

  if (error) {
    throw new Error(
      `Savollarni yuklab bo'lmadi: ${error.message}. Internetni yoki Supabase jadval sozlamalarini tekshiring.`
    );
  }

  if (!data || data.length === 0) {
    throw new Error(
      "Bazadan savollar topilmadi. Avval `supabase/migrations/001_sprint1_kesim.sql` skriptini Supabase SQL Editor'da ishga tushiring."
    );
  }

  return (data as Question[]).map((question) => ({
    ...question,
    question_options: [...(question.question_options ?? [])].sort(
      (a, b) => (OPTION_ORDER[a.option_label] ?? 99) - (OPTION_ORDER[b.option_label] ?? 99)
    ),
  }));
}

export async function saveTestAttempt(params: {
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  answers: AttemptAnswerPayload[];
}): Promise<string> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("Supabase ulanishi sozlanmagan.");
  }

  const { data, error } = await supabase
    .from('test_attempts')
    .insert({
      mode: 'sinov',
      status: 'yakunlandi',
      total_questions: params.totalQuestions,
      correct_count: params.correctCount,
      wrong_count: params.wrongCount,
      answers: params.answers,
    })
    .select('id')
    .single();

  if (error) {
    throw new Error(`Natijani bazaga saqlab bo'lmadi: ${error.message}`);
  }

  return data.id as string;
}
