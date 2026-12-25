export type QuizMode = 'learning' | 'exam';

export type ExamSubtype = 'official' | 'custom';

export type DifficultyLevel = 'all' | 'easy' | 'medium' | 'hard';

export type AttemptStatus = 'boshlandi' | 'yakunlandi' | 'tugallanmagan';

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
  /** Imtihon davomida serverdan yuborilmaydi; faqat test yakunlanganda ochiladi */
  is_correct?: boolean;
}

export interface Question {
  id: string;
  order_index: number;
  category_id: string | null;
  topic_title: string;
  question_text: string;
  /** Imtihon davomida yuborilmaydi; o'rganishda javobdan keyin, imtihonda yakunda ochiladi */
  explanation_text?: string;
  rule_reference?: string;
  illustration_key: string | null;
  image_url: string | null;
  is_road_sign: boolean;
  difficulty: 'easy' | 'medium' | 'hard';
  question_options: QuestionOption[];
}

export interface LearningFeedback {
  is_correct: boolean;
  correct_option_id: string;
  explanation_text: string;
  rule_reference: string;
}

export interface ExamSettings {
  question_count: number;
  time_limit_minutes: number;
  pass_threshold: number;
  guest_question_limit: number;
  guest_exam_limit: number;
}

export interface QuestionSummaryMeta {
  id: string;
  category_id: string | null;
  is_road_sign: boolean;
  has_image: boolean;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface DashboardStats {
  totalQuestions: number;
  topicCount: number;
  roadSignCount: number;
  withImagesCount: number;
  mistakesCount: number;
  savedCount: number;
  examSettings: ExamSettings;
  questionMeta: QuestionSummaryMeta[];
  mistakeQuestionIds: string[];
  savedQuestionIds: string[];
}

export interface QuizConfig {
  filterType: TestFilterType;
  mode: QuizMode;
  examSubtype?: ExamSubtype | null;
  title: string;
  categoryId?: string | null;
  difficulty?: DifficultyLevel;
  questionCount?: number | null;
  timeLimitMinutes?: number | null;
  questionIds?: string[];
}

export interface ActiveSessionMeta {
  id: string;
  mode: QuizMode;
  exam_subtype: ExamSubtype | null;
  filter_type: TestFilterType;
  category_id: string | null;
  difficulty_filter: DifficultyLevel;
  title: string;
  status: AttemptStatus;
  total_questions: number;
  time_limit_seconds: number | null;
  pass_threshold: number | null;
  created_at: string;
  expires_at: string | null;
  remaining_seconds: number | null;
  elapsed_seconds: number;
  current_index: number;
}

export interface ActiveSessionData {
  attempt: ActiveSessionMeta;
  questions: Question[];
  answers: Record<string, string>;
  feedback: Record<string, LearningFeedback>;
  examResults?: Record<string, boolean>;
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
  status: AttemptStatus;
  timedOut?: boolean;
  passThreshold?: number | null;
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
