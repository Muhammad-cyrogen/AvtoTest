import { isSupabaseConfigured, supabase } from '../lib/supabase';

export const QUESTION_IMAGES_BUCKET = 'question-images';

/**
 * `questions.image_url` qiymatini to'liq ko'rsatiladigan URLga aylantiradi.
 * - Agar to'liq http/https manzil bo'lsa, o'zini qaytaradi.
 * - Agar nisbiy Storage yo'li bo'lsa (masalan: `sign-stop-2-5.svg`),
 *   Supabase Storage `question-images` bucket public URL'ini hosil qiladi.
 */
export function resolveQuestionImageUrl(imageUrl: string | null | undefined): string | null {
  if (!imageUrl) return null;
  const trimmed = imageUrl.trim();
  if (!trimmed) return null;

  if (
    /^https?:\/\//i.test(trimmed) ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('/question-images/')
  ) {
    return trimmed;
  }

  if (!isSupabaseConfigured || !supabase) {
    return null;
  }

  const normalizedPath = trimmed.replace(/^\/+/, '');
  const { data } = supabase.storage.from(QUESTION_IMAGES_BUCKET).getPublicUrl(normalizedPath);
  return data.publicUrl;
}

/**
 * Savol uchun rasm faylini Supabase Storage `question-images` bucket'iga yuklaydi
 * va bazaga yozish uchun fayl yo'li hamda public URL qaytaradi.
 */
export async function uploadQuestionImage(
  file: File,
  customPath?: string
): Promise<{ path: string; publicUrl: string }> {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("Supabase ulanishi sozlanmagan.");
  }

  const allowedTypes = ['image/svg+xml', 'image/png', 'image/jpeg', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error("Faqat SVG, PNG, JPEG yoki WEBP rasm yuklash mumkin.");
  }

  const maxSizeBytes = 5 * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    throw new Error("Rasm hajmi 5 MB dan oshmasligi kerak.");
  }

  const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
  const storagePath = customPath ?? `${Date.now()}-${safeName}`;

  const { error } = await supabase.storage
    .from(QUESTION_IMAGES_BUCKET)
    .upload(storagePath, file, {
      contentType: file.type,
      upsert: true,
      cacheControl: '3600',
    });

  if (error) {
    throw new Error(`Rasmni yuklab bo'lmadi: ${error.message}`);
  }

  const { data } = supabase.storage.from(QUESTION_IMAGES_BUCKET).getPublicUrl(storagePath);
  return {
    path: storagePath,
    publicUrl: data.publicUrl,
  };
}
