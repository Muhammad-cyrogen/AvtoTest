import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  AdminCategory,
  AdminCategoryInput,
  AdminDashboardStats,
  AdminExamSettingsResponse,
  AdminQuestion,
  AdminQuestionInput,
  AdminReport,
  BulkImportQuestionPayload,
  BulkImportResult,
  ReportStatus,
} from '../types/admin';
import type { ExamSettings } from '../types/quiz';

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("Supabase ulanishi sozlanmagan. `.env` faylini tekshiring.");
  }
  return supabase;
}

export async function fetchAdminDashboardStats(): Promise<AdminDashboardStats> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('admin_get_dashboard_stats');
  if (error) {
    throw new Error(`Statistikani yuklab bo'lmadi: ${error.message}`);
  }
  return data as AdminDashboardStats;
}

export async function fetchAdminQuestions(): Promise<AdminQuestion[]> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('admin_list_questions');
  if (error) {
    throw new Error(`Savollarni yuklab bo'lmadi: ${error.message}`);
  }
  return (Array.isArray(data) ? data : []) as AdminQuestion[];
}

export async function saveAdminQuestion(input: AdminQuestionInput): Promise<AdminQuestion> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('admin_save_question', {
    p_id: input.id ?? null,
    p_category_id: input.category_id || null,
    p_topic_title: input.topic_title,
    p_question_text: input.question_text,
    p_question_text_ru: input.question_text_ru?.trim() || null,
    p_explanation_text: input.explanation_text,
    p_explanation_text_ru: input.explanation_text_ru?.trim() || null,
    p_rule_reference: input.rule_reference,
    p_image_url: input.image_url?.trim() || null,
    p_is_road_sign: input.is_road_sign,
    p_difficulty: input.difficulty,
    p_options: input.options.map((opt) => ({
      option_label: opt.option_label,
      option_text: opt.option_text.trim(),
      option_text_ru: opt.option_text_ru?.trim() || null,
      is_correct: opt.is_correct,
    })),
  });

  if (error) {
    throw new Error(`Savolni saqlab bo'lmadi: ${error.message}`);
  }
  return data as AdminQuestion;
}

export async function deleteAdminQuestion(id: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.rpc('admin_delete_question', { p_id: id });
  if (error) {
    throw new Error(`Savolni o'chirib bo'lmadi: ${error.message}`);
  }
}

export async function bulkImportAdminQuestions(
  items: BulkImportQuestionPayload[]
): Promise<BulkImportResult> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('admin_bulk_import_questions', {
    p_items: items,
  });

  if (error) {
    throw new Error(`Ommaviy import amalga oshmadi: ${error.message}`);
  }
  return data as BulkImportResult;
}

export async function fetchAdminCategories(): Promise<AdminCategory[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('categories')
    .select('id, slug, kind, title, title_ru, description, icon_key, order_index, created_at')
    .order('order_index', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(`Kategoriyalarni yuklab bo'lmadi: ${error.message}`);
  }

  return (data ?? []) as AdminCategory[];
}

export async function saveAdminCategory(input: AdminCategoryInput): Promise<AdminCategory> {
  const client = requireSupabase();
  const payload = {
    slug: input.slug.trim().toLowerCase(),
    kind: input.kind,
    title: input.title.trim(),
    title_ru: input.title_ru?.trim() || null,
    description: input.description.trim(),
    icon_key: input.icon_key.trim() || 'book',
    order_index: Number.isFinite(input.order_index) ? input.order_index : 0,
  };

  if (input.id) {
    const { data, error } = await client
      .from('categories')
      .update(payload)
      .eq('id', input.id)
      .select('id, slug, kind, title, title_ru, description, icon_key, order_index, created_at')
      .single();

    if (error) {
      throw new Error(`Kategoriyani yangilab bo'lmadi: ${error.message}`);
    }
    return data as AdminCategory;
  }

  const { data, error } = await client
    .from('categories')
    .insert(payload)
    .select('id, slug, kind, title, title_ru, description, icon_key, order_index, created_at')
    .single();

  if (error) {
    throw new Error(`Kategoriya qo'shib bo'lmadi: ${error.message}`);
  }
  return data as AdminCategory;
}

export async function deleteAdminCategory(id: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('categories').delete().eq('id', id);
  if (error) {
    throw new Error(`Kategoriyani o'chirib bo'lmadi: ${error.message}`);
  }
}

export async function fetchAdminReports(
  status: ReportStatus | 'all' = 'all'
): Promise<AdminReport[]> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('admin_list_reports', {
    p_status: status,
  });

  if (error) {
    throw new Error(`Shikoyatlarni yuklab bo'lmadi: ${error.message}`);
  }
  return (Array.isArray(data) ? data : []) as AdminReport[];
}

export async function updateAdminReportStatus(
  reportId: string,
  status: ReportStatus
): Promise<{ id: string; status: ReportStatus; resolved_at: string | null }> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('admin_update_report_status', {
    p_report_id: reportId,
    p_status: status,
  });

  if (error) {
    throw new Error(`Shikoyat holatini yangilab bo'lmadi: ${error.message}`);
  }
  return data as { id: string; status: ReportStatus; resolved_at: string | null };
}

export async function fetchAdminExamSettings(): Promise<AdminExamSettingsResponse> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('exam_settings')
    .select(
      'question_count, time_limit_minutes, pass_threshold, guest_question_limit, guest_exam_limit, updated_at'
    )
    .eq('id', 1)
    .maybeSingle();

  if (error) {
    throw new Error(`Imtihon sozlamalarini yuklab bo'lmadi: ${error.message}`);
  }

  return (
    (data as AdminExamSettingsResponse | null) ?? {
      question_count: 20,
      time_limit_minutes: 25,
      pass_threshold: 18,
      guest_question_limit: 20,
      guest_exam_limit: 1,
    }
  );
}

export async function updateAdminExamSettings(
  settings: ExamSettings
): Promise<AdminExamSettingsResponse> {
  const client = requireSupabase();
  const { data, error } = await client.rpc('admin_update_exam_settings', {
    p_question_count: settings.question_count,
    p_time_limit_minutes: settings.time_limit_minutes,
    p_pass_threshold: settings.pass_threshold,
    p_guest_question_limit: settings.guest_question_limit,
    p_guest_exam_limit: settings.guest_exam_limit,
  });

  if (error) {
    throw new Error(`Imtihon sozlamalarini saqlab bo'lmadi: ${error.message}`);
  }
  return data as AdminExamSettingsResponse;
}
