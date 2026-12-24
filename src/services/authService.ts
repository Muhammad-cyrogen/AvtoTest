import { getClientId } from '../lib/clientId';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      "Supabase ulanishi sozlanmagan. `.env` faylida `VITE_SUPABASE_URL` va `VITE_SUPABASE_ANON_KEY` borligini tekshiring."
    );
  }
  return supabase;
}

export function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return "Email yoki parol noto'g'ri. Qayta tekshirib ko'ring.";
  }
  if (lower.includes('email not confirmed')) {
    return "Email manzilingiz hali tasdiqlanmagan. Pochtangizdagi tasdiqlash havolasini bosing.";
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return "Bu email bilan hisob allaqachon yaratilgan. Kirish bo'limidan foydalaning.";
  }
  if (lower.includes('password should be at least')) {
    return "Parol kamida 6 ta belgidan iborat bo'lishi kerak.";
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return "Juda ko'p urinish bo'ldi. Biroz kutib, qayta urinib ko'ring.";
  }
  if (lower.includes('provider is not enabled') || lower.includes('unsupported provider')) {
    return "Google orqali kirish Supabase sozlamalarida hali yoqilmagan. Hozircha email va parol orqali kiring.";
  }
  if (lower.includes('network') || lower.includes('failed to fetch')) {
    return "Internet aloqasini tekshirib, qayta urinib ko'ring.";
  }
  return message;
}

export async function signInWithEmail(email: string, password: string) {
  const client = requireSupabase();
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    throw new Error(translateAuthError(error.message));
  }
  return data;
}

export async function signUpWithEmail(params: {
  fullName: string;
  email: string;
  password: string;
}) {
  const client = requireSupabase();
  const redirectTo = `${window.location.origin}/`;

  const { data, error } = await client.auth.signUp({
    email: params.email.trim(),
    password: params.password,
    options: {
      emailRedirectTo: redirectTo,
      data: {
        full_name: params.fullName.trim(),
      },
    },
  });
  if (error) {
    throw new Error(translateAuthError(error.message));
  }
  return {
    user: data.user,
    session: data.session,
    needsEmailConfirmation: Boolean(data.user && !data.session),
  };
}

export async function signInWithGoogle() {
  const client = requireSupabase();
  const redirectTo = `${window.location.origin}/`;

  const { data, error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      queryParams: {
        prompt: 'select_account',
      },
    },
  });
  if (error) {
    throw new Error(translateAuthError(error.message));
  }
  return data;
}

export async function requestPasswordReset(email: string) {
  const client = requireSupabase();
  const redirectTo = `${window.location.origin}/auth`;

  const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
    redirectTo,
  });
  if (error) {
    throw new Error(translateAuthError(error.message));
  }
}

export async function updatePassword(newPassword: string) {
  const client = requireSupabase();
  const { error } = await client.auth.updateUser({
    password: newPassword,
  });
  if (error) {
    throw new Error(translateAuthError(error.message));
  }
}

export async function signOutUser() {
  const client = requireSupabase();
  const { error } = await client.auth.signOut();
  if (error) {
    throw new Error(translateAuthError(error.message));
  }
}

export async function claimGuestDataForCurrentUser(): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  const clientId = getClientId();
  if (!clientId || clientId.length < 8) return;

  try {
    await supabase.rpc('claim_guest_data', {
      p_client_id: clientId,
    });
  } catch {
    // Mehmon ma'lumotlarini bog'lash ixtiyoriy — kirish oqimini to'xtatmaydi
  }
}
