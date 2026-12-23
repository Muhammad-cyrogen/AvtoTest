import { getClientId } from '../lib/clientId';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export async function fetchSavedQuestionIds(): Promise<string[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const clientId = getClientId();
  const { data, error } = await supabase
    .from('saved_questions')
    .select('question_id')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Saqlangan savollarni yuklab bo'lmadi: ${error.message}`);
  }

  return (data ?? []).map((row) => row.question_id as string);
}

export async function saveQuestion(questionId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("Supabase ulanishi sozlanmagan.");
  }

  const clientId = getClientId();
  const { error } = await supabase.from('saved_questions').upsert(
    {
      client_id: clientId,
      question_id: questionId,
    },
    { onConflict: 'client_id,question_id' }
  );

  if (error) {
    throw new Error(`Savolni saqlab bo'lmadi: ${error.message}`);
  }
}

export async function unsaveQuestion(questionId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("Supabase ulanishi sozlanmagan.");
  }

  const clientId = getClientId();
  const { error } = await supabase
    .from('saved_questions')
    .delete()
    .eq('client_id', clientId)
    .eq('question_id', questionId);

  if (error) {
    throw new Error(`Saqlangan savolni olib tashlab bo'lmadi: ${error.message}`);
  }
}

export async function toggleSavedQuestion(
  questionId: string,
  currentlySaved: boolean
): Promise<boolean> {
  if (currentlySaved) {
    await unsaveQuestion(questionId);
    return false;
  }
  await saveQuestion(questionId);
  return true;
}
