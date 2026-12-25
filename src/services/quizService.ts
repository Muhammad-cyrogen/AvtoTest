import { getClientId } from '../lib/clientId';
import { getActiveUserId, isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  ActiveSessionData,
  ActiveSessionMeta,
  AttemptStatus,
  Category,
  DashboardStats,
  DifficultyLevel,
  ExamSettings,
  ExamSubtype,
  LearningFeedback,
  Question,
  QuestionSummaryMeta,
  QuizConfig,
  QuizMode,
  QuizResultData,
  TestFilterType,
} from '../types/quiz';

const OPTION_ORDER: Record<string, number> = { A: 1, B: 2, C: 3, D: 4 };
const ACTIVE_SESSION_STORAGE_KEY = 'avto-active-attempt-id-v1';

const DEFAULT_EXAM_SETTINGS: ExamSettings = {
  question_count: 20,
  time_limit_minutes: 25,
  pass_threshold: 18,
  guest_question_limit: 20,
  guest_exam_limit: 1,
};

function ensureSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error(
      "Supabase ulanishi sozlanmagan. Loyiha ildizida `.env` faylini yaratib, `VITE_SUPABASE_URL` va `VITE_SUPABASE_ANON_KEY` qiymatlarini kiriting."
    );
  }
  return supabase;
}

function sortOptions(questions: Question[]): Question[] {
  return questions.map((question) => ({
    ...question,
    question_options: [...(question.question_options ?? [])].sort(
      (a, b) => (OPTION_ORDER[a.option_label] ?? 99) - (OPTION_ORDER[b.option_label] ?? 99)
    ),
  }));
}

export function getStoredActiveAttemptId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(ACTIVE_SESSION_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredActiveAttemptId(attemptId: string | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (attemptId) {
      localStorage.setItem(ACTIVE_SESSION_STORAGE_KEY, attemptId);
    } else {
      localStorage.removeItem(ACTIVE_SESSION_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

interface RawServerReviewPayload {
  attempt: {
    id: string;
    mode: string;
    exam_subtype: string | null;
    filter_type: string;
    category_id: string | null;
    difficulty_filter: string | null;
    title: string | null;
    status: AttemptStatus;
    total_questions: number;
    correct_count: number;
    wrong_count: number;
    pass_threshold: number | null;
    time_limit_seconds: number | null;
    duration_seconds: number;
    passed: boolean;
    timed_out?: boolean;
  };
  questions: Question[];
  selected_option_ids: Record<string, string>;
}

export function mapServerReviewToQuizResult(
  payload: RawServerReviewPayload,
  fallbackConfig?: QuizConfig
): QuizResultData {
  const attempt = payload.attempt;
  const questions = sortOptions(payload.questions ?? []);
  const selectedOptionIds = payload.selected_option_ids ?? {};
  const totalQuestions = attempt.total_questions || questions.length;
  const correctCount = attempt.correct_count ?? 0;
  const wrongCount =
    attempt.status === 'tugallanmagan'
      ? Math.max(0, totalQuestions - correctCount)
      : (attempt.wrong_count ?? Math.max(0, totalQuestions - correctCount));
  const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const mode: QuizMode = attempt.mode === 'learning' ? 'learning' : 'exam';
  const filterType = (attempt.filter_type || fallbackConfig?.filterType || 'mixed') as TestFilterType;
  const examSubtype = (attempt.exam_subtype as ExamSubtype | null) ?? fallbackConfig?.examSubtype ?? null;
  const difficulty = (attempt.difficulty_filter as DifficultyLevel | null) ?? fallbackConfig?.difficulty ?? 'all';

  const config: QuizConfig = {
    filterType,
    mode,
    examSubtype,
    categoryId: attempt.category_id ?? fallbackConfig?.categoryId ?? null,
    difficulty,
    questionCount: fallbackConfig?.questionCount ?? totalQuestions,
    timeLimitMinutes: attempt.time_limit_seconds ? Math.round(attempt.time_limit_seconds / 60) : null,
    title:
      attempt.title ||
      fallbackConfig?.title ||
      (mode === 'exam'
        ? examSubtype === 'custom'
          ? 'Erkin imtihon'
          : 'Rasmiy imtihon simulyatori'
        : "O'rganish testi"),
  };

  return {
    config,
    attemptId: attempt.id,
    status: attempt.status,
    timedOut: Boolean(attempt.timed_out),
    passThreshold: attempt.pass_threshold ?? null,
    savedToSupabase: true,
    saveError: null,
    totalQuestions,
    correctCount,
    wrongCount,
    percentage,
    durationSeconds: attempt.duration_seconds ?? 0,
    passed: Boolean(attempt.passed),
    questions,
    selectedOptionIds,
  };
}

export async function fetchDashboardSummary(): Promise<{
  categories: Category[];
  stats: DashboardStats;
}> {
  const client = ensureSupabase();
  const userId = await getActiveUserId();
  const clientId = getClientId();

  const savedQuery = userId
    ? client.from('saved_questions').select('question_id').eq('user_id', userId)
    : client
        .from('saved_questions')
        .select('question_id')
        .is('user_id', null)
        .eq('client_id', clientId);

  // RLS va inner join orqali faqat 'yakunlandi' urinishlardagi javoblar olinadi
  const answersQuery = userId
    ? client
        .from('attempt_answers')
        .select('question_id, is_correct, answered_at, test_attempts!inner(status)')
        .eq('user_id', userId)
        .eq('test_attempts.status', 'yakunlandi')
        .order('answered_at', { ascending: false })
    : client
        .from('attempt_answers')
        .select('question_id, is_correct, answered_at, test_attempts!inner(status)')
        .is('user_id', null)
        .eq('client_id', clientId)
        .eq('test_attempts.status', 'yakunlandi')
        .order('answered_at', { ascending: false });

  const [categoriesRes, questionsRes, settingsRes, savedRes, answersRes] = await Promise.all([
    client.from('categories').select('*').order('order_index', { ascending: true }),
    client
      .from('questions')
      .select('id, category_id, image_url, illustration_key, is_road_sign, difficulty'),
    client.from('exam_settings').select('*').eq('id', 1).maybeSingle(),
    savedQuery,
    answersQuery,
  ]);

  if (categoriesRes.error) {
    throw new Error(
      `Kategoriyalarni yuklab bo'lmadi: ${categoriesRes.error.message}. Migratsiyalar Supabase'da ishga tushirilganini tekshiring.`
    );
  }

  if (questionsRes.error) {
    throw new Error(`Savollar ma'lumotini yuklab bo'lmadi: ${questionsRes.error.message}`);
  }

  const rawQuestions = (questionsRes.data ?? []) as Array<{
    id: string;
    category_id: string | null;
    image_url: string | null;
    illustration_key: string | null;
    is_road_sign: boolean;
    difficulty: 'easy' | 'medium' | 'hard';
  }>;

  const countByCategory = new Map<string, number>();
  let roadSignCount = 0;
  let withImagesCount = 0;
  const questionMeta: QuestionSummaryMeta[] = [];

  for (const q of rawQuestions) {
    const hasImage = Boolean(q.image_url || q.illustration_key);
    if (q.category_id) {
      countByCategory.set(q.category_id, (countByCategory.get(q.category_id) ?? 0) + 1);
    }
    if (q.is_road_sign) roadSignCount += 1;
    if (hasImage) withImagesCount += 1;
    questionMeta.push({
      id: q.id,
      category_id: q.category_id,
      is_road_sign: Boolean(q.is_road_sign),
      has_image: hasImage,
      difficulty: q.difficulty || 'medium',
    });
  }

  const categories: Category[] = (categoriesRes.data ?? []).map((cat) => ({
    id: cat.id as string,
    slug: cat.slug as string,
    kind: cat.kind as 'topic' | 'road_sign',
    title: cat.title as string,
    description: (cat.description as string) ?? '',
    icon_key: (cat.icon_key as string) ?? 'book',
    order_index: (cat.order_index as number) ?? 0,
    questionCount: countByCategory.get(cat.id as string) ?? 0,
  }));

  const topicCount = categories.filter((c) => c.kind === 'topic').length;

  const latestByQuestion = new Map<string, boolean>();
  if (!answersRes.error && answersRes.data) {
    for (const row of answersRes.data) {
      const qId = row.question_id as string;
      if (!latestByQuestion.has(qId)) {
        latestByQuestion.set(qId, Boolean(row.is_correct));
      }
    }
  }
  const mistakeQuestionIds: string[] = [];
  for (const [qId, isCorrect] of latestByQuestion.entries()) {
    if (!isCorrect) mistakeQuestionIds.push(qId);
  }

  const savedQuestionIds = !savedRes.error && savedRes.data
    ? savedRes.data.map((row) => row.question_id as string)
    : [];

  const examSettings: ExamSettings =
    !settingsRes.error && settingsRes.data
      ? {
          question_count: settingsRes.data.question_count as number,
          time_limit_minutes: settingsRes.data.time_limit_minutes as number,
          pass_threshold: settingsRes.data.pass_threshold as number,
          guest_question_limit: settingsRes.data.guest_question_limit as number,
          guest_exam_limit: settingsRes.data.guest_exam_limit as number,
        }
      : DEFAULT_EXAM_SETTINGS;

  return {
    categories,
    stats: {
      totalQuestions: rawQuestions.length,
      topicCount,
      roadSignCount,
      withImagesCount,
      mistakesCount: mistakeQuestionIds.length,
      savedCount: savedQuestionIds.length,
      examSettings,
      questionMeta,
      mistakeQuestionIds,
      savedQuestionIds,
    },
  };
}

export type StartSessionResponse =
  | { status: 'started'; session: ActiveSessionData }
  | { status: 'empty' }
  | { status: 'limit_reached'; reason: 'exam' | 'questions' };

export async function startServerTestSession(config: QuizConfig): Promise<StartSessionResponse> {
  const client = ensureSupabase();

  const { data, error } = await client.rpc('start_test_session', {
    p_mode: config.mode,
    p_filter_type: config.filterType,
    p_exam_subtype: config.mode === 'exam' ? (config.examSubtype ?? 'official') : null,
    p_category_id: config.categoryId ?? null,
    p_difficulty: config.difficulty ?? 'all',
    p_question_count: config.questionCount ?? null,
    p_time_limit_minutes: config.timeLimitMinutes ?? null,
    p_question_ids: config.questionIds && config.questionIds.length > 0 ? config.questionIds : null,
    p_title: config.title,
  });

  if (error) {
    throw new Error(`Test sessiyasini boshlab bo'lmadi: ${error.message}`);
  }

  const raw = data as {
    status: string;
    reason?: 'exam' | 'questions';
    attempt?: ActiveSessionMeta;
    questions?: Question[];
    answers?: Record<string, string>;
    feedback?: Record<string, LearningFeedback>;
  };

  if (raw.status === 'limit_reached') {
    return { status: 'limit_reached', reason: raw.reason ?? 'questions' };
  }

  if (raw.status === 'empty' || !raw.attempt) {
    return { status: 'empty' };
  }

  setStoredActiveAttemptId(raw.attempt.id);

  return {
    status: 'started',
    session: {
      attempt: raw.attempt,
      questions: sortOptions(raw.questions ?? []),
      answers: raw.answers ?? {},
      feedback: raw.feedback ?? {},
      examResults: {},
    },
  };
}

export type ActiveSessionCheckResponse =
  | { status: 'none' }
  | { status: 'active'; session: ActiveSessionData }
  | { status: 'expired_finished'; result: QuizResultData };

export async function fetchActiveTestSession(
  attemptId?: string | null
): Promise<ActiveSessionCheckResponse> {
  const client = ensureSupabase();
  const { data, error } = await client.rpc('get_active_test_session', {
    p_attempt_id: attemptId ?? null,
  });

  if (error) {
    throw new Error(`Faol sessiyani tekshirib bo'lmadi: ${error.message}`);
  }

  const raw = data as {
    status: string;
    attempt?: ActiveSessionMeta;
    questions?: Question[];
    answers?: Record<string, string>;
    feedback?: Record<string, LearningFeedback>;
    exam_results?: Record<string, boolean>;
    result?: RawServerReviewPayload;
  };

  if (raw.status === 'expired_finished' && raw.result) {
    setStoredActiveAttemptId(null);
    return {
      status: 'expired_finished',
      result: mapServerReviewToQuizResult(raw.result),
    };
  }

  if (raw.status === 'active' && raw.attempt) {
    setStoredActiveAttemptId(raw.attempt.id);
    return {
      status: 'active',
      session: {
        attempt: raw.attempt,
        questions: sortOptions(raw.questions ?? []),
        answers: raw.answers ?? {},
        feedback: raw.feedback ?? {},
        examResults: raw.exam_results ?? {},
      },
    };
  }

  setStoredActiveAttemptId(null);
  return { status: 'none' };
}

export type SubmitAnswerResponse =
  | {
      status: 'saved';
      mode: 'learning';
      selected_option_id: string;
      feedback: LearningFeedback;
    }
  | {
      status: 'saved';
      mode: 'exam';
      selected_option_id: string;
      is_correct: boolean;
    }
  | {
      status: 'expired_finished';
      result: QuizResultData;
    }
  | {
      status: 'already_closed';
      attempt_status: AttemptStatus;
    };

export async function submitServerSessionAnswer(params: {
  attemptId: string;
  questionId: string;
  selectedOptionId: string;
  currentIndex: number;
}): Promise<SubmitAnswerResponse> {
  const client = ensureSupabase();

  const { data, error } = await client.rpc('submit_session_answer', {
    p_attempt_id: params.attemptId,
    p_question_id: params.questionId,
    p_selected_option_id: params.selectedOptionId,
    p_current_index: params.currentIndex,
  });

  if (error) {
    throw new Error(`Javobni saqlab bo'lmadi: ${error.message}`);
  }

  const raw = data as {
    status: string;
    mode?: QuizMode;
    selected_option_id?: string;
    is_correct?: boolean;
    feedback?: LearningFeedback;
    attempt_status?: AttemptStatus;
    result?: RawServerReviewPayload;
  };

  if (raw.status === 'expired_finished' && raw.result) {
    setStoredActiveAttemptId(null);
    return {
      status: 'expired_finished',
      result: mapServerReviewToQuizResult(raw.result),
    };
  }

  if (raw.status === 'already_closed') {
    setStoredActiveAttemptId(null);
    return {
      status: 'already_closed',
      attempt_status: raw.attempt_status ?? 'yakunlandi',
    };
  }

  if (raw.mode === 'learning' && raw.feedback) {
    return {
      status: 'saved',
      mode: 'learning',
      selected_option_id: raw.selected_option_id ?? params.selectedOptionId,
      feedback: raw.feedback,
    };
  }

  return {
    status: 'saved',
    mode: 'exam',
    selected_option_id: raw.selected_option_id ?? params.selectedOptionId,
    is_correct: Boolean(raw.is_correct),
  };
}

export async function updateServerSessionProgress(
  attemptId: string,
  currentIndex: number
): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  await supabase.rpc('update_session_progress', {
    p_attempt_id: attemptId,
    p_current_index: currentIndex,
  });
}

export async function finishServerTestSession(
  attemptId: string,
  timedOut = false,
  fallbackConfig?: QuizConfig
): Promise<QuizResultData> {
  const client = ensureSupabase();
  const { data, error } = await client.rpc('finish_test_session', {
    p_attempt_id: attemptId,
    p_timed_out: timedOut,
  });

  if (error) {
    throw new Error(`Testni yakunlab bo'lmadi: ${error.message}`);
  }

  setStoredActiveAttemptId(null);
  return mapServerReviewToQuizResult(data as RawServerReviewPayload, fallbackConfig);
}

export type AbandonSessionResponse =
  | { status: 'tugallanmagan' }
  | { status: 'expired_finished'; result: QuizResultData };

export async function abandonServerTestSession(
  attemptId: string
): Promise<AbandonSessionResponse> {
  const client = ensureSupabase();
  const { data, error } = await client.rpc('abandon_test_session', {
    p_attempt_id: attemptId,
  });

  if (error) {
    throw new Error(`Sessiyani to'xtatib bo'lmadi: ${error.message}`);
  }

  setStoredActiveAttemptId(null);

  const raw = data as {
    status: string;
    result?: RawServerReviewPayload;
  };

  if (raw.status === 'expired_finished' && raw.result) {
    return {
      status: 'expired_finished',
      result: mapServerReviewToQuizResult(raw.result),
    };
  }

  return { status: 'tugallanmagan' };
}

export async function fetchServerAttemptReview(attemptId: string): Promise<QuizResultData> {
  const client = ensureSupabase();
  const { data, error } = await client.rpc('get_attempt_review', {
    p_attempt_id: attemptId,
  });

  if (error) {
    throw new Error(`Urinish tahlilini yuklab bo'lmadi: ${error.message}`);
  }

  return mapServerReviewToQuizResult(data as RawServerReviewPayload);
}
