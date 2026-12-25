import { isSupabaseConfigured, supabase } from '../lib/supabase';

export async function submitFeedback(params: {
  message: string;
  contact?: string;
  page?: string;
}): Promise<{ id: string; status: string }> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("Supabase ulanishi sozlanmagan. Fikrni yuborib bo'lmadi.");
  }

  const message = params.message.trim();
  if (message.length < 5) {
    throw new Error('Iltimos, kamida 5 ta belgidan iborat fikr yozing.');
  }

  const { data, error } = await supabase.rpc('submit_feedback', {
    p_message: message,
    p_contact: params.contact?.trim() || null,
    p_page: params.page ?? null,
  });

  if (error) {
    throw new Error(`Fikrni yuborib bo'lmadi: ${error.message}`);
  }

  return data as { id: string; status: string };
}
