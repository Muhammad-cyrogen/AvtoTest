import { getClientId } from './clientId';
import { isSupabaseConfigured, supabase } from './supabase';
import type { GuestUsage } from '../types/auth';
import type { ExamSettings } from '../types/quiz';

const GUEST_USAGE_STORAGE_KEY = 'avto-guest-usage-v1';

interface LocalGuestRecord {
  answeredQuestions: number;
  completedExams: number;
}

const DEFAULT_LIMITS = {
  questionLimit: 20,
  examLimit: 1,
};

function readLocalGuestUsage(): LocalGuestRecord {
  if (typeof window === 'undefined') {
    return { answeredQuestions: 0, completedExams: 0 };
  }
  try {
    const raw = localStorage.getItem(GUEST_USAGE_STORAGE_KEY);
    if (!raw) return { answeredQuestions: 0, completedExams: 0 };
    const parsed = JSON.parse(raw) as Partial<LocalGuestRecord>;
    return {
      answeredQuestions: Math.max(0, Number(parsed.answeredQuestions) || 0),
      completedExams: Math.max(0, Number(parsed.completedExams) || 0),
    };
  } catch {
    return { answeredQuestions: 0, completedExams: 0 };
  }
}

function writeLocalGuestUsage(record: LocalGuestRecord): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(GUEST_USAGE_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // ignore storage errors
  }
}

export function clearLocalGuestUsage(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(GUEST_USAGE_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function buildGuestUsage(
  answeredQuestions: number,
  completedExams: number,
  examSettings?: ExamSettings | null
): GuestUsage {
  const questionLimit = examSettings?.guest_question_limit ?? DEFAULT_LIMITS.questionLimit;
  const examLimit = examSettings?.guest_exam_limit ?? DEFAULT_LIMITS.examLimit;

  const examReached = examLimit > 0 && completedExams >= examLimit;
  const questionsReached = answeredQuestions >= questionLimit;
  const limitReached = examReached || questionsReached;

  return {
    answeredQuestions,
    completedExams,
    questionLimit,
    examLimit,
    limitReached,
    reason: examReached ? 'exam' : questionsReached ? 'questions' : null,
  };
}

export function getLocalGuestUsage(examSettings?: ExamSettings | null): GuestUsage {
  const local = readLocalGuestUsage();
  return buildGuestUsage(local.answeredQuestions, local.completedExams, examSettings);
}

export function recordLocalGuestAttempt(params: {
  answeredCount: number;
  isExam: boolean;
  examSettings?: ExamSettings | null;
}): GuestUsage {
  const prev = readLocalGuestUsage();
  const next: LocalGuestRecord = {
    answeredQuestions: prev.answeredQuestions + Math.max(0, params.answeredCount),
    completedExams: prev.completedExams + (params.isExam ? 1 : 0),
  };
  writeLocalGuestUsage(next);
  return buildGuestUsage(next.answeredQuestions, next.completedExams, params.examSettings);
}

export async function fetchSyncedGuestUsage(
  examSettings?: ExamSettings | null
): Promise<GuestUsage> {
  const local = readLocalGuestUsage();

  if (!isSupabaseConfigured || !supabase) {
    return buildGuestUsage(local.answeredQuestions, local.completedExams, examSettings);
  }

  const clientId = getClientId();
  try {
    const [attemptsRes, answersRes] = await Promise.all([
      supabase
        .from('test_attempts')
        .select('mode, status, total_questions')
        .is('user_id', null)
        .eq('client_id', clientId),
      supabase
        .from('attempt_answers')
        .select('id', { count: 'exact', head: true })
        .is('user_id', null)
        .eq('client_id', clientId),
    ]);

    let dbExams = 0;
    let dbAttemptQuestions = 0;

    if (!attemptsRes.error && attemptsRes.data) {
      for (const row of attemptsRes.data) {
        if (row.status === 'yakunlandi') {
          if (row.mode === 'exam') {
            dbExams += 1;
          }
          dbAttemptQuestions += Number(row.total_questions) || 0;
        }
      }
    }

    const dbAnswers = !answersRes.error && typeof answersRes.count === 'number' ? answersRes.count : 0;
    const mergedAnswered = Math.max(local.answeredQuestions, dbAnswers, dbAttemptQuestions);
    const mergedExams = Math.max(local.completedExams, dbExams);

    writeLocalGuestUsage({
      answeredQuestions: mergedAnswered,
      completedExams: mergedExams,
    });

    return buildGuestUsage(mergedAnswered, mergedExams, examSettings);
  } catch {
    return buildGuestUsage(local.answeredQuestions, local.completedExams, examSettings);
  }
}
