import { getClientId } from '../lib/clientId';
import { getActiveUserId, isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  AttemptAnswerPayload,
  Category,
  DashboardStats,
  ExamSettings,
  Question,
  QuizConfig,
} from '../types/quiz';

const OPTION_ORDER: Record<string, number> = { A: 1, B: 2, C: 3, D: 4 };

const DEFAULT_EXAM_SETTINGS: ExamSettings = {
  question_count: 20,
  time_limit_minutes: 25,
  pass_threshold: 18,
  guest_question_limit: 20,
  guest_exam_limit: 1,
};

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

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Foydalanuvchi (yoki mehmon client_id) bo'yicha oxirgi urinishda xato javob berilgan
 * (hali to'g'ri yopilmagan) savollar ID ro'yxatini qaytaradi.
 */
export async function fetchActiveMistakeQuestionIds(): Promise<string[]> {
  const client = ensureSupabase();
  const userId = await getActiveUserId();
  const clientId = getClientId();

  let query = client
    .from('attempt_answers')
    .select('question_id, is_correct, answered_at')
    .order('answered_at', { ascending: false });

  query = userId
    ? query.eq('user_id', userId)
    : query.is('user_id', null).eq('client_id', clientId);

  const { data, error } = await query;

  if (error) {
    throw new Error(`Xato qilingan savollarni olishda xato: ${error.message}`);
  }

  const latestByQuestion = new Map<string, boolean>();
  for (const row of data ?? []) {
    const qId = row.question_id as string;
    if (!latestByQuestion.has(qId)) {
      latestByQuestion.set(qId, Boolean(row.is_correct));
    }
  }

  const wrongIds: string[] = [];
  for (const [qId, isCorrect] of latestByQuestion.entries()) {
    if (!isCorrect) wrongIds.push(qId);
  }
  return wrongIds;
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

  const answersQuery = userId
    ? client
        .from('attempt_answers')
        .select('question_id, is_correct, answered_at')
        .eq('user_id', userId)
        .order('answered_at', { ascending: false })
    : client
        .from('attempt_answers')
        .select('question_id, is_correct, answered_at')
        .is('user_id', null)
        .eq('client_id', clientId)
        .order('answered_at', { ascending: false });

  const [categoriesRes, questionsRes, settingsRes, savedRes, answersRes] = await Promise.all([
    client.from('categories').select('*').order('order_index', { ascending: true }),
    client
      .from('questions')
      .select('id, category_id, image_url, illustration_key, is_road_sign'),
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
  }>;

  const countByCategory = new Map<string, number>();
  let roadSignCount = 0;
  let withImagesCount = 0;

  for (const q of rawQuestions) {
    if (q.category_id) {
      countByCategory.set(q.category_id, (countByCategory.get(q.category_id) ?? 0) + 1);
    }
    if (q.is_road_sign) roadSignCount += 1;
    if (q.image_url || q.illustration_key) withImagesCount += 1;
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
  let mistakesCount = 0;
  for (const isCorrect of latestByQuestion.values()) {
    if (!isCorrect) mistakesCount += 1;
  }

  const savedCount = !savedRes.error && savedRes.data ? savedRes.data.length : 0;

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
      mistakesCount,
      savedCount,
      examSettings,
    },
  };
}

export async function fetchQuestionsForConfig(config: QuizConfig): Promise<Question[]> {
  const client = ensureSupabase();
  const userId = await getActiveUserId();
  const clientId = getClientId();

  if (config.questionIds && config.questionIds.length > 0) {
    const { data, error } = await client
      .from('questions')
      .select(QUESTION_SELECT)
      .in('id', config.questionIds)
      .order('order_index', { ascending: true });

    if (error) throw new Error(`Savollarni yuklab bo'lmadi: ${error.message}`);
    return sortOptions((data ?? []) as Question[]);
  }

  if (config.filterType === 'saved') {
    const savedQuery = userId
      ? client
          .from('saved_questions')
          .select('question_id')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
      : client
          .from('saved_questions')
          .select('question_id')
          .is('user_id', null)
          .eq('client_id', clientId)
          .order('created_at', { ascending: false });

    const { data: savedRows, error: savedErr } = await savedQuery;

    if (savedErr) throw new Error(`Saqlangan savollarni olishda xato: ${savedErr.message}`);
    const ids = (savedRows ?? []).map((r) => r.question_id as string);
    if (ids.length === 0) return [];

    const { data, error } = await client
      .from('questions')
      .select(QUESTION_SELECT)
      .in('id', ids)
      .order('order_index', { ascending: true });

    if (error) throw new Error(`Saqlangan savollarni yuklab bo'lmadi: ${error.message}`);
    return sortOptions((data ?? []) as Question[]);
  }

  if (config.filterType === 'mistakes') {
    const wrongIds = await fetchActiveMistakeQuestionIds();
    if (wrongIds.length === 0) return [];

    const { data, error } = await client
      .from('questions')
      .select(QUESTION_SELECT)
      .in('id', wrongIds)
      .order('order_index', { ascending: true });

    if (error) throw new Error(`Xato qilingan savollarni yuklab bo'lmadi: ${error.message}`);
    return sortOptions((data ?? []) as Question[]);
  }

  let query = client.from('questions').select(QUESTION_SELECT);

  if (config.filterType === 'category' && config.categoryId) {
    query = query.eq('category_id', config.categoryId);
  } else if (config.filterType === 'road_signs') {
    query = query.eq('is_road_sign', true);
    if (config.categoryId) {
      query = query.eq('category_id', config.categoryId);
    }
  } else if (config.filterType === 'with_images') {
    query = query.or('image_url.not.is.null,illustration_key.not.is.null');
  }

  const { data, error } = await query.order('order_index', { ascending: true });

  if (error) {
    throw new Error(
      `Savollarni yuklab bo'lmadi: ${error.message}. Internetni yoki Supabase jadval sozlamalarini tekshiring.`
    );
  }

  const normalized = sortOptions((data ?? []) as Question[]);
  if (config.filterType === 'mixed') {
    return shuffleArray(normalized);
  }

  return normalized;
}

export async function saveTestAttempt(params: {
  config: QuizConfig;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  durationSeconds: number;
  passed: boolean;
  answers: AttemptAnswerPayload[];
}): Promise<string> {
  const client = ensureSupabase();
  const userId = await getActiveUserId();
  const clientId = getClientId();

  const { data, error } = await client
    .from('test_attempts')
    .insert({
      user_id: userId,
      client_id: userId ? null : clientId,
      mode: params.config.mode,
      status: 'yakunlandi',
      filter_type: params.config.filterType,
      category_id: params.config.categoryId ?? null,
      total_questions: params.totalQuestions,
      correct_count: params.correctCount,
      wrong_count: params.wrongCount,
      duration_seconds: params.durationSeconds,
      passed: params.passed,
      completed_at: new Date().toISOString(),
      answers: params.answers,
    })
    .select('id')
    .single();

  if (error) {
    throw new Error(`Natijani bazaga saqlab bo'lmadi: ${error.message}`);
  }

  const attemptId = data.id as string;

  if (params.answers.length > 0) {
    const answerRows = params.answers.map((ans) => ({
      attempt_id: attemptId,
      question_id: ans.question_id,
      selected_option_id: ans.selected_option_id || null,
      is_correct: ans.is_correct,
      user_id: userId,
      client_id: userId ? null : clientId,
    }));

    const { error: answersError } = await client
      .from('attempt_answers')
      .upsert(answerRows, { onConflict: 'attempt_id,question_id' });

    if (answersError) {
      throw new Error(
        `Urinish saqlandi, lekin batafsil javoblar yozilmadi: ${answersError.message}`
      );
    }
  }

  return attemptId;
}
