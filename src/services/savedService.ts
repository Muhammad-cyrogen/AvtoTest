import { getClientId } from '../lib/clientId';
import { getActiveUserId, isSupabaseConfigured, supabase } from '../lib/supabase';

export async function fetchSavedQuestionIds(): Promise<string[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const userId = await getActiveUserId();
  const clientId = getClientId();

  const query = userId
    ? supabase
        .from('saved_questions')
        .select('question_id')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
    : supabase
        .from('saved_questions')
        .select('question_id')
        .is('user_id', null)
        .eq('client_id', clientId)
        .order('created_at', { ascending: false });

  const { data, error } = await query;

  if (error) {
    throw new Error(`Saqlangan savollarni yuklab bo'lmadi: ${error.message}`);
  }

  return (data ?? []).map((row) => row.question_id as string);
}

export async function saveQuestion(questionId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("Supabase ulanishi sozlanmagan.");
  }

  const userId = await getActiveUserId();
  const clientId = getClientId();

  const { error } = userId
    ? await supabase.from('saved_questions').upsert(
        {
          user_id: userId,
          client_id: null,
          question_id: questionId,
        },
        { onConflict: 'user_id,question_id' }
      )
    : await supabase.from('saved_questions').upsert(
        {
          user_id: null,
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

  const userId = await getActiveUserId();
  const clientId = getClientId();

  const query = userId
    ? supabase
        .from('saved_questions')
        .delete()
        .eq('user_id', userId)
        .eq('question_id', questionId)
    : supabase
        .from('saved_questions')
        .delete()
        .is('user_id', null)
        .eq('client_id', clientId)
        .eq('question_id', questionId);

  const { error } = await query;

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
