import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { ScriptMode } from '../lib/transliterate';
import type {
  AttemptHistoryItem,
  ProfileDashboardData,
  TopicMistakeStat,
  UserProfile,
} from '../types/auth';
import type { Question, QuizConfig, QuizMode, QuizResultData, TestFilterType } from '../types/quiz';

const OPTION_ORDER: Record<string, number> = { A: 1, B: 2, C: 3, D: 4 };

const QUESTION_SELECT = `
  id,
  order_index,
  category_id,
  topic_title,
  question_text,
  explanation_text,
  rule_reference,
  illustration_key,
  image_url,
  is_road_sign,
  difficulty,
  question_options (
    id,
    question_id,
    option_label,
    option_text,
    is_correct
  )
`;

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error("Supabase ulanishi sozlanmagan.");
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

export async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('profiles')
    .select('id, full_name, email, avatar_url, role, preferred_lang, plan, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Profil ma'lumotini yuklab bo'lmadi: ${error.message}`);
  }
  if (!data) return null;

  const lang: ScriptMode = data.preferred_lang === 'uz_kir' ? 'uz_kir' : 'uz_lat';
  return {
    id: data.id as string,
    full_name: (data.full_name as string) ?? '',
    email: (data.email as string | null) ?? null,
    avatar_url: (data.avatar_url as string | null) ?? null,
    role: data.role === 'admin' ? 'admin' : 'user',
    preferred_lang: lang,
    plan: (data.plan as 'free' | 'premium' | null) ?? null,
    created_at: data.created_at as string,
    updated_at: data.updated_at as string,
  };
}

export async function updateUserProfile(
  userId: string,
  updates: {
    full_name?: string;
    preferred_lang?: ScriptMode;
    avatar_url?: string | null;
  }
): Promise<UserProfile> {
  const client = requireSupabase();
  const payload: Record<string, unknown> = {};
  if (updates.full_name !== undefined) payload.full_name = updates.full_name.trim();
  if (updates.preferred_lang !== undefined) payload.preferred_lang = updates.preferred_lang;
  if (updates.avatar_url !== undefined) payload.avatar_url = updates.avatar_url;

  const { data, error } = await client
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select('id, full_name, email, avatar_url, role, preferred_lang, plan, created_at, updated_at')
    .single();

  if (error) {
    throw new Error(`Profilni yangilab bo'lmadi: ${error.message}`);
  }

  const lang: ScriptMode = data.preferred_lang === 'uz_kir' ? 'uz_kir' : 'uz_lat';
  return {
    id: data.id as string,
    full_name: (data.full_name as string) ?? '',
    email: (data.email as string | null) ?? null,
    avatar_url: (data.avatar_url as string | null) ?? null,
    role: data.role === 'admin' ? 'admin' : 'user',
    preferred_lang: lang,
    plan: (data.plan as 'free' | 'premium' | null) ?? null,
    created_at: data.created_at as string,
    updated_at: data.updated_at as string,
  };
}

const ALLOWED_AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_AVATAR_SIZE = 2 * 1024 * 1024; // 2 MB

export async function uploadProfileAvatar(userId: string, file: File): Promise<string> {
  const client = requireSupabase();

  if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
    throw new Error("Faqat PNG, JPG yoki WebP rasm yuklash mumkin.");
  }
  if (file.size > MAX_AVATAR_SIZE) {
    throw new Error("Rasm hajmi 2 MB dan oshmasligi kerak.");
  }

  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const filePath = `${userId}/avatar.${ext}`;

  const { error: uploadError } = await client.storage.from('avatars').upload(filePath, file, {
    cacheControl: '3600',
    upsert: true,
    contentType: file.type,
  });

  if (uploadError) {
    throw new Error(`Rasmni yuklab bo'lmadi: ${uploadError.message}`);
  }

  const { data } = client.storage.from('avatars').getPublicUrl(filePath);
  const cacheBustedUrl = `${data.publicUrl}?v=${Date.now()}`;

  await updateUserProfile(userId, { avatar_url: cacheBustedUrl });
  return cacheBustedUrl;
}

export async function fetchProfileDashboardData(userId: string): Promise<ProfileDashboardData> {
  const client = requireSupabase();

  const [attemptsRes, answersRes, savedRes, categoriesRes, questionsMetaRes] = await Promise.all([
    client
      .from('test_attempts')
      .select(
        'id, mode, status, filter_type, category_id, total_questions, correct_count, wrong_count, duration_seconds, passed, created_at, completed_at'
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(50),
    client
      .from('attempt_answers')
      .select('question_id, is_correct, answered_at')
      .eq('user_id', userId)
      .order('answered_at', { ascending: false }),
    client
      .from('saved_questions')
      .select('question_id, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    client.from('categories').select('id, title'),
    client.from('questions').select('id, topic_title, category_id'),
  ]);

  if (attemptsRes.error) {
    throw new Error(`Testlar tarixini yuklab bo'lmadi: ${attemptsRes.error.message}`);
  }
  if (answersRes.error) {
    throw new Error(`Javoblar statistikasini yuklab bo'lmadi: ${answersRes.error.message}`);
  }
  if (savedRes.error) {
    throw new Error(`Saqlangan savollarni yuklab bo'lmadi: ${savedRes.error.message}`);
  }

  const categoryTitleById = new Map<string, string>();
  for (const cat of categoriesRes.data ?? []) {
    categoryTitleById.set(cat.id as string, cat.title as string);
  }

  const questionMetaById = new Map<string, { topicTitle: string; categoryId: string | null }>();
  for (const q of questionsMetaRes.data ?? []) {
    questionMetaById.set(q.id as string, {
      topicTitle: (q.topic_title as string) ?? 'Umumiy YHQ',
      categoryId: (q.category_id as string | null) ?? null,
    });
  }

  const history: AttemptHistoryItem[] = (attemptsRes.data ?? []).map((row) => ({
    id: row.id as string,
    mode: row.mode as string,
    status: row.status as 'boshlandi' | 'yakunlandi' | 'tugallanmagan',
    filter_type: (row.filter_type as string) ?? 'mixed',
    category_id: (row.category_id as string | null) ?? null,
    category_title: row.category_id ? (categoryTitleById.get(row.category_id as string) ?? null) : null,
    total_questions: (row.total_questions as number) ?? 0,
    correct_count: (row.correct_count as number) ?? 0,
    wrong_count: (row.wrong_count as number) ?? 0,
    duration_seconds: (row.duration_seconds as number | null) ?? null,
    passed: (row.passed as boolean | null) ?? null,
    created_at: row.created_at as string,
    completed_at: (row.completed_at as string | null) ?? null,
  }));

  // Chala yakunlangan (`tugallanmagan`) urinishlar umumiy muvaffaqiyat foiziga ta'sir qilmaydi (PRD qoidasi)
  const completedAttempts = history.filter((item) => item.status === 'yakunlandi');
  const passedTests = completedAttempts.filter((item) => item.passed === true).length;

  const rawAnswers = (answersRes.data ?? []) as Array<{
    question_id: string;
    is_correct: boolean;
    answered_at: string;
  }>;

  let totalAnswered = 0;
  let correctAnswers = 0;
  const latestByQuestion = new Map<string, boolean>();
  const topicCounters = new Map<
    string,
    { topicTitle: string; categoryId: string | null; wrongCount: number; totalAnswered: number }
  >();

  for (const row of rawAnswers) {
    totalAnswered += 1;
    if (row.is_correct) correctAnswers += 1;

    if (!latestByQuestion.has(row.question_id)) {
      latestByQuestion.set(row.question_id, Boolean(row.is_correct));
    }

    const meta = questionMetaById.get(row.question_id);
    const topicTitle = meta?.topicTitle ?? 'Umumiy YHQ';
    const existing = topicCounters.get(topicTitle) ?? {
      topicTitle,
      categoryId: meta?.categoryId ?? null,
      wrongCount: 0,
      totalAnswered: 0,
    };
    existing.totalAnswered += 1;
    if (!row.is_correct) existing.wrongCount += 1;
    topicCounters.set(topicTitle, existing);
  }

  const activeMistakeIds: string[] = [];
  for (const [qId, isCorrect] of latestByQuestion.entries()) {
    if (!isCorrect) activeMistakeIds.push(qId);
  }

  const weakTopics: TopicMistakeStat[] = Array.from(topicCounters.values())
    .filter((entry) => entry.wrongCount > 0)
    .map((entry) => ({
      ...entry,
      errorRate: Math.round((entry.wrongCount / entry.totalAnswered) * 100),
    }))
    .sort((a, b) => b.wrongCount - a.wrongCount || b.errorRate - a.errorRate)
    .slice(0, 5);

  const savedIds = (savedRes.data ?? []).map((row) => row.question_id as string);

  const uniqueQuestionIdsToLoad = Array.from(new Set([...activeMistakeIds, ...savedIds]));
  const questionById = new Map<string, Question>();

  if (uniqueQuestionIdsToLoad.length > 0) {
    const { data: qData } = await client
      .from('questions')
      .select(QUESTION_SELECT)
      .in('id', uniqueQuestionIdsToLoad);

    for (const q of sortOptions((qData ?? []) as Question[])) {
      questionById.set(q.id, q);
    }
  }

  const mistakeQuestions = activeMistakeIds
    .map((id) => questionById.get(id))
    .filter((q): q is Question => Boolean(q));

  const savedQuestions = savedIds
    .map((id) => questionById.get(id))
    .filter((q): q is Question => Boolean(q));

  const accuracyPercent =
    totalAnswered > 0 ? Math.round((correctAnswers / totalAnswered) * 100) : 0;

  return {
    stats: {
      completedTests: completedAttempts.length,
      passedTests,
      totalAnswered,
      correctAnswers,
      accuracyPercent,
      activeMistakesCount: activeMistakeIds.length,
      savedQuestionsCount: savedIds.length,
    },
    history,
    weakTopics,
    mistakeQuestions,
    savedQuestions,
  };
}

export async function fetchAttemptResultById(attemptId: string): Promise<QuizResultData> {
  const client = requireSupabase();

  const { data: attempt, error } = await client
    .from('test_attempts')
    .select(
      'id, mode, filter_type, category_id, total_questions, correct_count, wrong_count, duration_seconds, passed, answers'
    )
    .eq('id', attemptId)
    .single();

  if (error || !attempt) {
    throw new Error("Urinish tafsilotlarini yuklab bo'lmadi.");
  }

  const storedAnswers = Array.isArray(attempt.answers)
    ? (attempt.answers as Array<{
        question_id?: string;
        selected_option_id?: string;
      }>)
    : [];

  let questionIds = storedAnswers
    .map((a) => a.question_id)
    .filter((id): id is string => Boolean(id));

  const selectedOptionIds: Record<string, string> = {};
  for (const a of storedAnswers) {
    if (a.question_id && a.selected_option_id) {
      selectedOptionIds[a.question_id] = a.selected_option_id;
    }
  }

  if (questionIds.length === 0) {
    const { data: answerRows } = await client
      .from('attempt_answers')
      .select('question_id, selected_option_id')
      .eq('attempt_id', attemptId);

    for (const row of answerRows ?? []) {
      const qId = row.question_id as string;
      questionIds.push(qId);
      if (row.selected_option_id) {
        selectedOptionIds[qId] = row.selected_option_id as string;
      }
    }
  }

  questionIds = Array.from(new Set(questionIds));
  let questions: Question[] = [];
  if (questionIds.length > 0) {
    const { data: qData } = await client
      .from('questions')
      .select(QUESTION_SELECT)
      .in('id', questionIds);

    const byId = new Map<string, Question>();
    for (const q of sortOptions((qData ?? []) as Question[])) {
      byId.set(q.id, q);
    }
    questions = questionIds
      .map((id) => byId.get(id))
      .filter((q): q is Question => Boolean(q));
  }

  const totalQuestions = (attempt.total_questions as number) || questions.length;
  const correctCount = (attempt.correct_count as number) || 0;
  const wrongCount = (attempt.wrong_count as number) || Math.max(0, totalQuestions - correctCount);
  const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const filterType = ((attempt.filter_type as TestFilterType) || 'mixed') as TestFilterType;
  const mode: QuizMode = attempt.mode === 'learning' ? 'learning' : 'exam';
  const config: QuizConfig = {
    filterType,
    mode,
    title:
      filterType === 'mistakes'
        ? 'Xatolar ustida ishlash'
        : filterType === 'saved'
          ? 'Saqlangan savollar'
          : filterType === 'road_signs'
            ? "Yo'l belgilari"
            : filterType === 'with_images'
              ? 'Rasmli savollar'
              : mode === 'exam'
                ? 'Imtihon natijasi'
                : "O'rganish testi",
    categoryId: (attempt.category_id as string | null) ?? null,
  };

  return {
    config,
    attemptId: attempt.id as string,
    savedToSupabase: true,
    saveError: null,
    totalQuestions,
    correctCount,
    wrongCount,
    percentage,
    durationSeconds: (attempt.duration_seconds as number | null) ?? 0,
    passed: Boolean(attempt.passed),
    questions,
    selectedOptionIds,
  };
}
