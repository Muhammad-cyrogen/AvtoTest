export type QuizMode = 'learning' | 'exam';

export type TestFilterType =
  | 'mixed'
  | 'category'
  | 'road_signs'
  | 'with_images'
  | 'mistakes'
  | 'saved';

export type CategoryKind = 'topic' | 'road_sign';

export interface Category {
  id: string;
  slug: string;
  kind: CategoryKind;
  title: string;
  description: string;
  icon_key: string;
  order_index: number;
  questionCount: number;
}

export interface QuestionOption {
  id: string;
  question_id: string;
  option_label: 'A' | 'B' | 'C' | 'D';
  option_text: string;
  is_correct: boolean;
}

export interface Question {
  id: string;
  order_index: number;
  category_id: string | null;
  topic_title: string;
  question_text: string;
  explanation_text: string;
  rule_reference: string;
  illustration_key: string | null;
  image_url: string | null;
  is_road_sign: boolean;
  difficulty: 'easy' | 'medium' | 'hard';
  question_options: QuestionOption[];
}

export interface ExamSettings {
  question_count: number;
  time_limit_minutes: number;
  pass_threshold: number;
  guest_question_limit: number;
  guest_exam_limit: number;
}

export interface DashboardStats {
  totalQuestions: number;
  topicCount: number;
  roadSignCount: number;
  withImagesCount: number;
  mistakesCount: number;
  savedCount: number;
  examSettings: ExamSettings;
}

export interface QuizConfig {
  filterType: TestFilterType;
  mode: QuizMode;
  title: string;
  categoryId?: string | null;
  questionIds?: string[];
}

export interface AttemptAnswerPayload {
  question_id: string;
  selected_option_id: string;
  selected_label: string;
  is_correct: boolean;
}

export interface QuizResultData {
  config: QuizConfig;
  attemptId: string | null;
  savedToSupabase: boolean;
  saveError: string | null;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  percentage: number;
  durationSeconds: number;
  passed: boolean;
  questions: Question[];
  selectedOptionIds: Record<string, string>;
}
