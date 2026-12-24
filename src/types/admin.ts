import type { CategoryKind, ExamSettings } from './quiz';

export type AdminSection =
  | 'overview'
  | 'questions'
  | 'categories'
  | 'import'
  | 'reports'
  | 'settings';

export interface AdminDashboardStats {
  total_questions: number;
  total_categories: number;
  total_users: number;
  today_attempts: number;
  open_reports: number;
  total_reports: number;
}

export interface AdminQuestionOption {
  id?: string;
  question_id?: string;
  option_label: 'A' | 'B' | 'C' | 'D';
  option_text: string;
  option_text_ru?: string | null;
  is_correct: boolean;
}

export interface AdminQuestion {
  id: string;
  order_index: number;
  category_id: string | null;
  topic_title: string;
  question_text: string;
  question_text_ru: string | null;
  explanation_text: string;
  explanation_text_ru: string | null;
  rule_reference: string;
  illustration_key: string | null;
  image_url: string | null;
  is_road_sign: boolean;
  difficulty: 'easy' | 'medium' | 'hard';
  created_at: string;
  updated_at: string;
  options: AdminQuestionOption[];
}

export interface AdminQuestionInput {
  id?: string | null;
  category_id: string | null;
  topic_title: string;
  question_text: string;
  question_text_ru?: string | null;
  explanation_text: string;
  explanation_text_ru?: string | null;
  rule_reference: string;
  image_url?: string | null;
  is_road_sign: boolean;
  difficulty: 'easy' | 'medium' | 'hard';
  options: AdminQuestionOption[];
}

export interface AdminCategory {
  id: string;
  slug: string;
  kind: CategoryKind;
  title: string;
  title_ru: string | null;
  description: string;
  icon_key: string;
  order_index: number;
  created_at?: string;
}

export interface AdminCategoryInput {
  id?: string;
  slug: string;
  kind: CategoryKind;
  title: string;
  title_ru?: string | null;
  description: string;
  icon_key: string;
  order_index: number;
}

export type ReportStatus = 'open' | 'reviewed' | 'resolved' | 'dismissed';

export interface AdminReport {
  id: string;
  question_id: string;
  user_id: string | null;
  client_id: string | null;
  reason: string;
  status: ReportStatus;
  created_at: string;
  resolved_at: string | null;
  question_order_index: number;
  question_topic_title: string;
  question_text: string;
  reporter_name: string | null;
  reporter_email: string | null;
}

export interface BulkImportQuestionPayload {
  category_id?: string | null;
  category_slug?: string | null;
  topic_title?: string | null;
  question_text: string;
  question_text_ru?: string | null;
  explanation_text: string;
  explanation_text_ru?: string | null;
  rule_reference?: string | null;
  image_url?: string | null;
  is_road_sign?: boolean;
  difficulty?: 'easy' | 'medium' | 'hard';
  options: {
    option_label: 'A' | 'B' | 'C' | 'D';
    option_text: string;
    option_text_ru?: string | null;
    is_correct: boolean;
  }[];
}

export interface BulkImportResult {
  inserted_count: number;
  skipped_duplicates: number;
  failed_count: number;
  errors: { row: number; message: string }[];
}

export interface AdminExamSettingsResponse extends ExamSettings {
  updated_at?: string;
}
