const CLIENT_ID_STORAGE_KEY = 'avto-client-id';

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * S2 (auth'dan oldingi) bosqichida saqlangan savollar va xato qilingan javoblarni
 * ushbu brauzerga bog'lash uchun barqaror anonim identifikator qaytaradi.
 * S3'da Supabase Auth ulanganda `user_id` bilan birlashtiriladi.
 */
export function getClientId(): string {
  if (typeof window === 'undefined') return 'server-client';

  try {
    const existing = localStorage.getItem(CLIENT_ID_STORAGE_KEY);
    if (existing && existing.length >= 8) {
      return existing;
    }
    const created = generateUuid();
    localStorage.setItem(CLIENT_ID_STORAGE_KEY, created);
    return created;
  } catch {
    return 'fallback-client';
  }
}
