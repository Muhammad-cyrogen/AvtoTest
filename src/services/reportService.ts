import { isSupabaseConfigured, supabase } from '../lib/supabase';

export async function submitQuestionReport(params: {
  questionId: string;
  reason: string;
}): Promise<{ id: string; status: string }> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("Supabase ulanishi sozlanmagan. Shikoyatni yuborib bo'lmadi.");
  }

  const trimmed = params.reason.trim();
  if (trimmed.length < 5) {
    throw new Error('Iltimos, xato haqida kamida 5 ta belgi kiriting.');
  }

  const { data, error } = await supabase.rpc('submit_question_report', {
    p_question_id: params.questionId,
    p_reason: trimmed,
  });

  if (error) {
    throw new Error(`Shikoyatni yuborib bo'lmadi: ${error.message}`);
  }

  return data as { id: string; status: string };
}
