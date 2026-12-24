import type { ScriptMode } from '../lib/transliterate';
import type { Question, QuizMode, TestFilterType } from './quiz';

export type UserRole = 'user' | 'admin';

export interface UserProfile {
  id: string;
  full_name: string;
  email: string | null;
  avatar_url: string | null;
  role: UserRole;
  preferred_lang: ScriptMode;
  plan: 'free' | 'premium' | null;
  created_at: string;
  updated_at: string;
}

export interface AttemptHistoryItem {
  id: string;
  mode: QuizMode | string;
  status: 'boshlandi' | 'yakunlandi' | 'tugallanmagan';
  filter_type: TestFilterType | string;
  category_id: string | null;
  category_title: string | null;
  total_questions: number;
  correct_count: number;
  wrong_count: number;
  duration_seconds: number | null;
  passed: boolean | null;
  created_at: string;
  completed_at: string | null;
}

export interface TopicMistakeStat {
  topicTitle: string;
  categoryId: string | null;
  wrongCount: number;
  totalAnswered: number;
  errorRate: number;
}

export interface ProfileStats {
  completedTests: number;
  passedTests: number;
  totalAnswered: number;
  correctAnswers: number;
  accuracyPercent: number;
  activeMistakesCount: number;
  savedQuestionsCount: number;
}

export interface ProfileDashboardData {
  stats: ProfileStats;
  history: AttemptHistoryItem[];
  weakTopics: TopicMistakeStat[];
  mistakeQuestions: Question[];
  savedQuestions: Question[];
}

export interface GuestUsage {
  answeredQuestions: number;
  completedExams: number;
  questionLimit: number;
  examLimit: number;
  limitReached: boolean;
  reason: 'exam' | 'questions' | null;
}
