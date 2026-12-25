import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Lightbulb,
  Loader2,
  Moon,
  RefreshCw,
  Sun,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import { ScriptSwitcher } from '../components/Header';
import { QuestionImage } from '../components/QuestionImage';
import { QuestionReportModal } from '../components/QuestionReportModal';
import { useScript } from '../context/ScriptContext';
import type { ThemeMode } from '../hooks/useTheme';
import {
  abandonServerTestSession,
  finishServerTestSession,
  startServerTestSession,
  submitServerSessionAnswer,
  updateServerSessionProgress,
} from '../services/quizService';
import { fetchSavedQuestionIds, toggleSavedQuestion } from '../services/savedService';
import type {
  ActiveSessionData,
  LearningFeedback,
  Question,
  QuizConfig,
  QuizResultData,
} from '../types/quiz';

interface QuizPageProps {
  config: QuizConfig;
  initialSession?: ActiveSessionData | null;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onPauseExit: () => void;
  onAbandonExit: () => void;
  onFinish: (result: QuizResultData) => void;
  onGuestLimitReached: (reason: 'exam' | 'questions') => void;
  onSavedChange: () => void;
}

function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function QuizPage({
  config,
  initialSession = null,
  theme,
  onToggleTheme,
  onPauseExit,
  onAbandonExit,
  onFinish,
  onGuestLimitReached,
  onSavedChange,
}: QuizPageProps) {
  const { t } = useScript();

  const [session, setSession] = useState<ActiveSessionData | null>(initialSession);
  const [questions, setQuestions] = useState<Question[]>(initialSession?.questions ?? []);
  const [loading, setLoading] = useState(!initialSession);
  const [error, setError] = useState<string | null>(null);
  const [isEmpty, setIsEmpty] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(initialSession?.attempt.current_index ?? 0);
  const [selectedOptionIds, setSelectedOptionIds] = useState<Record<string, string>>(
    initialSession?.answers ?? {}
  );
  const [feedbackMap, setFeedbackMap] = useState<Record<string, LearningFeedback>>(
    initialSession?.feedback ?? {}
  );
  const [examResults, setExamResults] = useState<Record<string, boolean>>(
    initialSession?.examResults ?? {}
  );

  // Tarmoq uzilganda serverga yuborilmagan javoblarni saqlab turamiz
  const [pendingSync, setPendingSync] = useState<Record<string, string>>({});
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncingPending, setSyncingPending] = useState(false);
  const [checkingQuestionId, setCheckingQuestionId] = useState<string | null>(null);

  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [savingQuestionId, setSavingQuestionId] = useState<string | null>(null);
  const [saveFeedbackError, setSaveFeedbackError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);
  const [abandoning, setAbandoning] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);
  const [reportTarget, setReportTarget] = useState<{ id: string; label: string } | null>(null);

  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  // Taymer: imtihonda teskari sanoq (remainingSeconds), vaqtsiz rejimda o'tgan vaqt (elapsedSeconds)
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(
    initialSession?.attempt.remaining_seconds ?? null
  );
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(
    initialSession?.attempt.elapsed_seconds ?? 0
  );

  const deadlineMsRef = useRef<number | null>(
    initialSession && initialSession.attempt.remaining_seconds !== null
      ? Date.now() + initialSession.attempt.remaining_seconds * 1000
      : null
  );
  const startBaseMsRef = useRef<number>(
    Date.now() - (initialSession?.attempt.elapsed_seconds ?? 0) * 1000
  );
  const autoFinishTriggeredRef = useRef(false);
  const pendingSyncRef = useRef<Record<string, string>>({});
  pendingSyncRef.current = pendingSync;
  const selectedOptionIdsRef = useRef<Record<string, string>>({});
  selectedOptionIdsRef.current = selectedOptionIds;
  const examResultsRef = useRef<Record<string, boolean>>({});
  examResultsRef.current = examResults;
  const committingIdsRef = useRef<Set<string>>(new Set());

  const isLearning = (session?.attempt.mode ?? config.mode) === 'learning';
  const sessionTitle = session?.attempt.title ?? config.title;
  const attemptId = session?.attempt.id ?? null;

  // Tarmoq holatini kuzatish
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const hydrateSession = useCallback((nextSession: ActiveSessionData) => {
    setSession(nextSession);
    setQuestions(nextSession.questions);
    setSelectedOptionIds(nextSession.answers ?? {});
    setFeedbackMap(nextSession.feedback ?? {});
    setExamResults(nextSession.examResults ?? {});
    setPendingSync({});
    setSyncError(null);
    setFinishError(null);
    setIsEmpty(nextSession.questions.length === 0);
    setCurrentIndex(
      Math.min(
        Math.max(0, nextSession.attempt.current_index ?? 0),
        Math.max(0, nextSession.questions.length - 1)
      )
    );
    autoFinishTriggeredRef.current = false;

    if (nextSession.attempt.remaining_seconds !== null) {
      deadlineMsRef.current = Date.now() + nextSession.attempt.remaining_seconds * 1000;
      setRemainingSeconds(nextSession.attempt.remaining_seconds);
    } else {
      deadlineMsRef.current = null;
      setRemainingSeconds(null);
    }
    startBaseMsRef.current = Date.now() - (nextSession.attempt.elapsed_seconds ?? 0) * 1000;
    setElapsedSeconds(nextSession.attempt.elapsed_seconds ?? 0);
  }, []);

  const initSession = useCallback(async () => {
    setLoading(true);
    setError(null);
    setIsEmpty(false);
    setSaveFeedbackError(null);

    try {
      const [sessionRes, savedList] = await Promise.all([
        initialSession
          ? Promise.resolve({ status: 'started' as const, session: initialSession })
          : startServerTestSession(config),
        fetchSavedQuestionIds().catch(() => [] as string[]),
      ]);

      setSavedIds(new Set(savedList));

      if (sessionRes.status === 'limit_reached') {
        onGuestLimitReached(sessionRes.reason);
        return;
      }

      if (sessionRes.status === 'empty') {
        setSession(null);
        setQuestions([]);
        setIsEmpty(true);
        return;
      }

      hydrateSession(sessionRes.session);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Savollarni yuklab bo'lmadi. Internetni tekshirib, qayta urinib ko'ring."
      );
    } finally {
      setLoading(false);
    }
  }, [config, hydrateSession, initialSession, onGuestLimitReached]);

  useEffect(() => {
    void initSession();
  }, [initSession]);

  // Imtihon rejimida tanlangan javobni "Keyingi" / savol almashishda serverda tasdiqlash
  const commitExamDraft = useCallback(
    async (questionId: string, optionId: string, nextIndex: number) => {
      if (!attemptId || isLearning) return;
      if (questionId in examResultsRef.current || committingIdsRef.current.has(questionId)) return;

      committingIdsRef.current.add(questionId);
      try {
        const res = await submitServerSessionAnswer({
          attemptId,
          questionId,
          selectedOptionId: optionId,
          currentIndex: nextIndex,
        });

        if (res.status === 'expired_finished') {
          onFinish(res.result);
          return;
        }

        if (res.status === 'saved' && res.mode === 'exam') {
          setSelectedOptionIds((prev) => ({ ...prev, [questionId]: res.selected_option_id }));
          setExamResults((prev) => ({ ...prev, [questionId]: res.is_correct }));
        }

        setPendingSync((prev) => {
          if (!(questionId in prev)) return prev;
          const copy = { ...prev };
          delete copy[questionId];
          return copy;
        });
      } catch {
        setPendingSync((prev) => ({ ...prev, [questionId]: optionId }));
        setSyncError(
          "Internet aloqasi uzilgan. Javobingiz saqlab turilibdi — ulanish tiklangach avtomatik yuboriladi."
        );
      } finally {
        committingIdsRef.current.delete(questionId);
      }
    },
    [attemptId, isLearning, onFinish]
  );

  // Kutilayotgan (va imtihonda hali tasdiqlanmagan) javoblarni serverga yuborish
  const flushPendingAnswers = useCallback(
    async (includeUncommittedDrafts = false): Promise<QuizResultData | null> => {
      if (!attemptId) return null;

      const toSend: Record<string, string> = { ...pendingSyncRef.current };
      if (includeUncommittedDrafts && !isLearning) {
        for (const [qId, optId] of Object.entries(selectedOptionIdsRef.current)) {
          if (!(qId in examResultsRef.current)) {
            toSend[qId] = optId;
          }
        }
      }

      const entries = Object.entries(toSend);
      if (entries.length === 0) return null;

      setSyncingPending(true);
      setSyncError(null);
      const stillFailed: Record<string, string> = {};

      for (const [qId, optId] of entries) {
        try {
          const res = await submitServerSessionAnswer({
            attemptId,
            questionId: qId,
            selectedOptionId: optId,
            currentIndex,
          });
          if (res.status === 'expired_finished') {
            setPendingSync({});
            setSyncingPending(false);
            return res.result;
          }
          if (res.status === 'saved' && res.mode === 'learning') {
            setFeedbackMap((prev) => ({ ...prev, [qId]: res.feedback }));
          } else if (res.status === 'saved' && res.mode === 'exam') {
            setExamResults((prev) => ({ ...prev, [qId]: res.is_correct }));
          }
        } catch {
          stillFailed[qId] = optId;
        }
      }

      setPendingSync(stillFailed);
      setSyncingPending(false);

      if (Object.keys(stillFailed).length > 0) {
        setSyncError(
          "Internet aloqasi uzilgan. Javoblaringiz brauzerda saqlab turilibdi — ulanish tiklangach qayta yuboring."
        );
      }
      return null;
    },
    [attemptId, currentIndex, isLearning]
  );

  // Internet tiklanganda avtomatik sinxronizatsiya
  useEffect(() => {
    if (!isOffline && Object.keys(pendingSyncRef.current).length > 0) {
      void flushPendingAnswers().then((expiredResult) => {
        if (expiredResult) onFinish(expiredResult);
      });
    }
  }, [isOffline, flushPendingAnswers, onFinish]);

  const handleFinish = useCallback(
    async (timedOut = false) => {
      if (!attemptId || submitting) return;
      setSubmitting(true);
      setFinishError(null);

      try {
        // Avval tasdiqlanmagan qoralama javoblar va internet uzilishi sababli qolgan javoblarni jo'natamiz
        const expiredDuringFlush = await flushPendingAnswers(true);
        if (expiredDuringFlush) {
          onFinish(expiredDuringFlush);
          return;
        }

        if (Object.keys(pendingSyncRef.current).length > 0 && !timedOut) {
          setFinishError(
            "Ba'zi javoblar internet yo'qligi sababli serverga yetib bormadi. Internetni tekshirib qayta urinib ko'ring."
          );
          setSubmitting(false);
          return;
        }

        const resultData = await finishServerTestSession(attemptId, timedOut, config);
        onFinish(resultData);
      } catch (err) {
        setFinishError(
          err instanceof Error
            ? err.message
            : "Testni yakunlab bo'lmadi. Internetni tekshirib qayta urinib ko'ring."
        );
        if (timedOut) {
          autoFinishTriggeredRef.current = false;
        }
      } finally {
        setSubmitting(false);
      }
    },
    [attemptId, config, flushPendingAnswers, onFinish, submitting]
  );

  // Taymer ishlashi (imtihonda teskari sanoq va nolga tushganda avtomatik yakunlash)
  useEffect(() => {
    if (loading || error || !session || questions.length === 0) return;

    const timer = window.setInterval(() => {
      if (deadlineMsRef.current !== null) {
        const secsLeft = Math.max(0, Math.ceil((deadlineMsRef.current - Date.now()) / 1000));
        setRemainingSeconds(secsLeft);
        if (secsLeft <= 0 && !autoFinishTriggeredRef.current) {
          autoFinishTriggeredRef.current = true;
          void handleFinish(true);
        }
      } else {
        setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startBaseMsRef.current) / 1000)));
      }
    }, 500);

    return () => window.clearInterval(timer);
  }, [loading, error, session, questions.length, handleFinish]);

  const goToIndex = useCallback(
    (nextIndex: number) => {
      const clamped = Math.min(Math.max(0, nextIndex), Math.max(0, questions.length - 1));

      // Imtihon rejimida joriy savolda tanlangan javob "Keyingi" yoki boshqa savolga o'tilganda tasdiqlanadi
      if (!isLearning && clamped !== currentIndex) {
        const leavingQuestion = questions[currentIndex];
        if (leavingQuestion) {
          const draftOptionId = selectedOptionIdsRef.current[leavingQuestion.id];
          if (draftOptionId && !(leavingQuestion.id in examResultsRef.current)) {
            void commitExamDraft(leavingQuestion.id, draftOptionId, clamped);
          }
        }
      }

      setCurrentIndex(clamped);
      if (attemptId) {
        void updateServerSessionProgress(attemptId, clamped).catch(() => {
          // progress sinxronizatsiyasi muhim emas, foydalanuvchini to'xtatmaymiz
        });
      }
    },
    [attemptId, commitExamDraft, currentIndex, isLearning, questions]
  );

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(selectedOptionIds).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;
  const progressPercent =
    questions.length > 0 ? Math.round(((currentIndex + 1) / questions.length) * 100) : 0;

  const currentSelectedOptionId = currentQuestion
    ? selectedOptionIds[currentQuestion.id]
    : undefined;
  const currentFeedback = currentQuestion ? feedbackMap[currentQuestion.id] : undefined;
  const showLearningFeedback = isLearning && Boolean(currentFeedback);
  const currentExamResult =
    !isLearning && currentQuestion && currentQuestion.id in examResults
      ? examResults[currentQuestion.id]
      : undefined;
  const isCurrentQuestionLocked =
    showLearningFeedback || currentExamResult !== undefined;

  const handleSelectOption = useCallback(
    async (questionId: string, optionId: string) => {
      if (!attemptId || submitting) return;

      // Imtihon rejimida: "Keyingi" bosilguncha erkin o'zgartirish mumkin;
      // "Keyingi" orqali serverda tasdiqlangach (yashil/qizil bo'lgach) qulflanadi.
      if (!isLearning) {
        if (questionId in examResultsRef.current || committingIdsRef.current.has(questionId)) {
          return;
        }
        setSyncError(null);
        setSelectedOptionIds((prev) => ({
          ...prev,
          [questionId]: optionId,
        }));
        return;
      }

      // O'rganish rejimida: darhol serverda tekshiriladi va izoh ochiladi
      if (checkingQuestionId === questionId || feedbackMap[questionId]) {
        return;
      }

      setSyncError(null);
      setSelectedOptionIds((prev) => ({
        ...prev,
        [questionId]: optionId,
      }));
      setCheckingQuestionId(questionId);

      try {
        const res = await submitServerSessionAnswer({
          attemptId,
          questionId,
          selectedOptionId: optionId,
          currentIndex,
        });

        if (res.status === 'expired_finished') {
          onFinish(res.result);
          return;
        }

        if (res.status === 'saved' && res.mode === 'learning') {
          setSelectedOptionIds((prev) => ({ ...prev, [questionId]: res.selected_option_id }));
          setFeedbackMap((prev) => ({
            ...prev,
            [questionId]: res.feedback,
          }));
        }

        setPendingSync((prev) => {
          if (!(questionId in prev)) return prev;
          const copy = { ...prev };
          delete copy[questionId];
          return copy;
        });
      } catch {
        // Tarmoq uzilgan bo'lsa tanlovni yo'qotmaymiz
        setPendingSync((prev) => ({
          ...prev,
          [questionId]: optionId,
        }));
        setSyncError(
          "Internet aloqasi uzilgan. Javobni tekshirish uchun qayta yuborish tugmasini bosing."
        );
      } finally {
        setCheckingQuestionId(null);
      }
    },
    [attemptId, checkingQuestionId, currentIndex, feedbackMap, isLearning, onFinish, submitting]
  );

  // Klaviatura tugmalari: F1, F2, F3, F4 orqali A, B, C, D variantlarini tanlash
  useEffect(() => {
    if (loading || error || submitting || showExitModal || reportTarget || !currentQuestion) {
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const fnKeyMap: Record<string, number> = {
        F1: 0,
        F2: 1,
        F3: 2,
        F4: 3,
      };

      const optIndex = fnKeyMap[e.key];
      if (optIndex === undefined) return;

      const option = currentQuestion.question_options[optIndex];
      if (!option) return;

      e.preventDefault();
      void handleSelectOption(currentQuestion.id, option.id);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentQuestion, error, handleSelectOption, loading, reportTarget, showExitModal, submitting]);

  const handleToggleSave = async (questionId: string) => {
    if (savingQuestionId === questionId) return;
    const currentlySaved = savedIds.has(questionId);
    setSaveFeedbackError(null);
    setSavingQuestionId(questionId);

    setSavedIds((prev) => {
      const next = new Set(prev);
      if (currentlySaved) next.delete(questionId);
      else next.add(questionId);
      return next;
    });

    try {
      await toggleSavedQuestion(questionId, currentlySaved);
      onSavedChange();
    } catch (err) {
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (currentlySaved) next.add(questionId);
        else next.delete(questionId);
        return next;
      });
      setSaveFeedbackError(
        err instanceof Error ? err.message : "Savolni saqlashda xato yuz berdi."
      );
    } finally {
      setSavingQuestionId(null);
    }
  };

  const handleExitClick = () => {
    if (!session || questions.length === 0) {
      onPauseExit();
      return;
    }
    setShowExitModal(true);
  };

  const handlePauseAndLeave = () => {
    if (attemptId) {
      void updateServerSessionProgress(attemptId, currentIndex).catch(() => {});
    }
    setShowExitModal(false);
    onPauseExit();
  };

  const handleAbandonAndLeave = async () => {
    if (!attemptId || abandoning) return;
    setAbandoning(true);
    try {
      const res = await abandonServerTestSession(attemptId);
      setShowExitModal(false);
      if (res.status === 'expired_finished') {
        onFinish(res.result);
        return;
      }
      onAbandonExit();
    } catch (err) {
      setSyncError(
        err instanceof Error
          ? err.message
          : "Sessiyani to'xtatib bo'lmadi. Internetni tekshiring."
      );
      setShowExitModal(false);
    } finally {
      setAbandoning(false);
    }
  };

  const pendingCount = Object.keys(pendingSync).length;
  const isTimerDanger = remainingSeconds !== null && remainingSeconds <= 60;
  const isTimerWarning =
    remainingSeconds !== null && remainingSeconds > 60 && remainingSeconds <= 180;

  return (
    <div className="flex min-h-screen flex-col">
      {/* Chalg'itmaydigan yuqori holat satri (DESIGN.md) */}
      <header
        className="sticky top-0 z-20 h-16 border-b"
        style={{
          backgroundColor: 'var(--sirt)',
          borderColor: 'var(--chegara)',
        }}
      >
        <div className="mx-auto flex h-full w-full max-w-[760px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4">
          <button
            type="button"
            onClick={handleExitClick}
            disabled={submitting}
            className="btn-secondary inline-flex h-10 shrink-0 cursor-pointer items-center gap-1 rounded-xl px-2.5 text-sm font-semibold sm:px-3"
          >
            <X className="h-4 w-4" />
            <span className="hidden sm:inline">{t('Chiqish')}</span>
          </button>

          <div className="flex min-w-0 flex-1 items-center gap-2.5 px-1">
            <div
              className="h-2.5 flex-1 overflow-hidden rounded-full"
              style={{ backgroundColor: 'var(--skelet)' }}
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full transition-all duration-200"
                style={{
                  width: `${progressPercent}%`,
                  backgroundColor: 'var(--asosiy)',
                }}
              />
            </div>
            <span className="shrink-0 text-xs font-semibold tabular-nums sm:text-sm">
              {questions.length > 0 ? `${currentIndex + 1} / ${questions.length}` : '0 / 0'}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Imtihon teskari taymeri (telefonda ham ko'rinadi) yoki o'tgan vaqt */}
            <span
              className={`items-center gap-1 rounded-lg border px-2 py-1 text-xs font-bold tabular-nums ${
                remainingSeconds !== null ? 'inline-flex' : 'hidden sm:inline-flex'
              }`}
              style={
                isTimerDanger
                  ? {
                      backgroundColor: 'var(--xato-fon)',
                      borderColor: 'var(--xato-chegara)',
                      color: 'var(--xato)',
                    }
                  : isTimerWarning
                    ? {
                        backgroundColor: 'var(--urgu-fon)',
                        borderColor: 'var(--urgu-chegara)',
                        color: 'var(--urgu)',
                      }
                    : {
                        backgroundColor: 'var(--fon)',
                        borderColor: 'var(--chegara)',
                        color: 'var(--matn-ikkinchi)',
                      }
              }
              title={remainingSeconds !== null ? t('Qolgan vaqt') : t("Sarflangan vaqt")}
            >
              <Clock className="h-3.5 w-3.5" />
              {remainingSeconds !== null
                ? formatSeconds(remainingSeconds)
                : formatSeconds(elapsedSeconds)}
            </span>

            <ScriptSwitcher compact />

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={t(theme === 'dark' ? "Yorug' temaga o'tish" : "Tungi temaga o'tish")}
              className="btn-secondary flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl"
            >
              {theme === 'dark' ? (
                <Sun className="h-[18px] w-[18px]" style={{ color: 'var(--urgu)' }} />
              ) : (
                <Moon className="h-[18px] w-[18px]" style={{ color: 'var(--matn)' }} />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col gap-5 px-4 py-5 sm:py-6">
        {/* Tarmoq uzilishi yoki sinxronizatsiya ogohlantirishi */}
        {(isOffline || syncError || pendingCount > 0) && (
          <div
            className="flex flex-col justify-between gap-2.5 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center"
            style={{
              backgroundColor: 'var(--urgu-fon)',
              borderColor: 'var(--urgu-chegara)',
            }}
          >
            <div className="flex items-start gap-2">
              <WifiOff className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--urgu)' }} />
              <span>
                {isOffline
                  ? t(
                      "Internet aloqasi uzildi. Tanlangan javoblaringiz saqlanib turibdi, ulanish tiklangach yuboriladi."
                    )
                  : t(
                      syncError ??
                        `${pendingCount} ta javob hali serverga yuborilmadi. Qayta yuborishni bosing.`
                    )}
              </span>
            </div>
            {pendingCount > 0 && (
              <button
                type="button"
                disabled={syncingPending || isOffline}
                onClick={() =>
                  void flushPendingAnswers().then((expiredResult) => {
                    if (expiredResult) onFinish(expiredResult);
                  })
                }
                className="btn-secondary inline-flex min-h-[36px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold"
              >
                {syncingPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                {t('Qayta yuborish')}
              </button>
            )}
          </div>
        )}

        {/* Yakunlash xatosi */}
        {finishError && (
          <div
            className="flex flex-col justify-between gap-2.5 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center"
            style={{
              backgroundColor: 'var(--xato-fon)',
              borderColor: 'var(--xato-chegara)',
              color: 'var(--xato)',
            }}
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{t(finishError)}</span>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleFinish(remainingSeconds === 0)}
              className="btn-secondary inline-flex min-h-[36px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t('Qayta urinish')}
            </button>
          </div>
        )}

        {/* Yuklanmoqda holati */}
        {loading && (
          <div className="surface-card flex flex-col gap-4 rounded-2xl p-5 sm:p-6">
            <div
              className="h-4 w-44 animate-pulse rounded-md"
              style={{ backgroundColor: 'var(--skelet)' }}
            />
            <div
              className="h-7 w-full animate-pulse rounded-lg"
              style={{ backgroundColor: 'var(--skelet)' }}
            />
            <div
              className="h-7 w-3/4 animate-pulse rounded-lg"
              style={{ backgroundColor: 'var(--skelet)' }}
            />
            <div className="mt-2 flex flex-col gap-3">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-14 w-full animate-pulse rounded-xl"
                  style={{ backgroundColor: 'var(--skelet)' }}
                />
              ))}
            </div>
            <p className="text-center text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
              {t('Savollar yuklanmoqda...')}
            </p>
          </div>
        )}

        {/* Xato holati */}
        {!loading && error && (
          <div
            className="flex flex-col gap-4 rounded-2xl border p-5 sm:p-6"
            style={{
              backgroundColor: 'var(--xato-fon)',
              borderColor: 'var(--xato-chegara)',
            }}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--xato)' }} />
              <div className="flex flex-col gap-1">
                <h2 className="text-lg font-bold" style={{ color: 'var(--xato)' }}>
                  {t("Savollarni yuklab bo'lmadi")}
                </h2>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--matn)' }}>
                  {t(error)}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => void initSession()}
                className="btn-primary inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-5 text-sm font-semibold"
              >
                <RefreshCw className="h-4 w-4" />
                {t('Qayta urinish')}
              </button>
              <button
                type="button"
                onClick={onPauseExit}
                className="btn-secondary inline-flex min-h-[44px] cursor-pointer items-center rounded-xl px-5 text-sm font-semibold"
              >
                {t('Orqaga qaytish')}
              </button>
            </div>
          </div>
        )}

        {/* Bo'sh ro'yxat holati */}
        {!loading && !error && (isEmpty || questions.length === 0) && (
          <div className="surface-card flex flex-col items-center gap-3 rounded-2xl p-8 text-center">
            {config.filterType === 'mistakes' ? (
              <CheckCircle2 className="h-8 w-8" style={{ color: 'var(--muvaffaqiyat)' }} />
            ) : (
              <BookOpen className="h-8 w-8" style={{ color: 'var(--matn-ikkinchi)' }} />
            )}
            <h2 className="text-lg font-bold">
              {config.filterType === 'mistakes'
                ? t("Hali xato qilingan savollar yo'q — ajoyib natija!")
                : config.filterType === 'saved'
                  ? t("Hali saqlangan savollar yo'q")
                  : t("Bu bo'limda savollar topilmadi")}
            </h2>
            <p className="max-w-[42ch] text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
              {t("Boshqa test turini yoki qiyinlik darajasini tanlab mashqni davom ettiring.")}
            </p>
            <button
              type="button"
              onClick={onPauseExit}
              className="btn-primary mt-1 inline-flex min-h-[46px] cursor-pointer items-center rounded-xl px-6 text-sm font-semibold"
            >
              {t('Orqaga qaytish')}
            </button>
          </div>
        )}

        {/* Asosiy savol ekrani */}
        {!loading && !error && currentQuestion && (
          <>
            {/* Rejim va bo'lim meta satri */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded-full px-2.5 py-1"
                  style={
                    isLearning
                      ? {
                          backgroundColor: 'var(--urgu-fon)',
                          color: 'var(--urgu)',
                        }
                      : {
                          backgroundColor: 'var(--asosiy-yumshoq)',
                          color: 'var(--asosiy-matn)',
                        }
                  }
                >
                  {isLearning
                    ? t("O'rganish rejimi")
                    : session?.attempt.exam_subtype === 'custom'
                      ? t('Erkin imtihon')
                      : t('Rasmiy imtihon')}
                </span>
                <span style={{ color: 'var(--matn-ikkinchi)' }}>{t(sessionTitle)}</span>
              </div>
              <span style={{ color: 'var(--matn-ikkinchi)' }}>
                {t(`Belgilandi: ${answeredCount} / ${questions.length}`)}
              </span>
            </div>

            {/* Savol raqamlari qatori (DESIGN.md: 1–20 bitta qatorda, to'g'ri yashil / noto'g'ri qizil) */}
            <nav
              aria-label={t("Savollar ro'yxati")}
              className={`flex items-center gap-1.5 sm:flex-wrap sm:justify-center sm:gap-1.5 ${
                questions.length > 20
                  ? 'flex-nowrap justify-start overflow-x-auto pb-1 sm:overflow-visible sm:pb-0'
                  : 'flex-wrap justify-center'
              }`}
            >
              {questions.map((q, idx) => {
                const isActive = idx === currentIndex;
                const isAnswered = Boolean(selectedOptionIds[q.id]);
                const fb = feedbackMap[q.id];
                const gradedResult: boolean | undefined = isLearning
                  ? fb?.is_correct
                  : q.id in examResults
                    ? examResults[q.id]
                    : undefined;

                let style: React.CSSProperties;
                if (gradedResult !== undefined) {
                  if (gradedResult) {
                    style = isActive
                      ? {
                          backgroundColor: 'var(--muvaffaqiyat)',
                          borderColor: 'var(--muvaffaqiyat)',
                          color: '#FFFFFF',
                          boxShadow: '0 0 0 2px var(--fon), 0 0 0 4px var(--asosiy)',
                        }
                      : {
                          backgroundColor: 'var(--muvaffaqiyat-fon)',
                          borderColor: 'var(--muvaffaqiyat-chegara)',
                          color: 'var(--muvaffaqiyat)',
                        };
                  } else {
                    style = isActive
                      ? {
                          backgroundColor: 'var(--xato)',
                          borderColor: 'var(--xato)',
                          color: '#FFFFFF',
                          boxShadow: '0 0 0 2px var(--fon), 0 0 0 4px var(--asosiy)',
                        }
                      : {
                          backgroundColor: 'var(--xato-fon)',
                          borderColor: 'var(--xato-chegara)',
                          color: 'var(--xato)',
                        };
                  }
                } else if (isActive) {
                  style = {
                    backgroundColor: 'var(--asosiy)',
                    borderColor: 'var(--asosiy)',
                    color: '#FFFFFF',
                  };
                } else if (isAnswered) {
                  style = {
                    backgroundColor: 'var(--asosiy-yumshoq)',
                    borderColor: 'var(--asosiy)',
                    color: 'var(--asosiy-matn)',
                  };
                } else {
                  style = {
                    backgroundColor: 'var(--sirt)',
                    borderColor: 'var(--chegara)',
                    color: 'var(--matn-ikkinchi)',
                  };
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => goToIndex(idx)}
                    className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border text-xs font-bold tabular-nums transition-colors sm:h-[30px] sm:w-[30px] sm:text-[13px]"
                    style={style}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </nav>

            {/* Savol kartasi */}
            <section className="surface-card flex flex-col gap-5 rounded-2xl p-5 sm:p-7">
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="text-xs font-bold tracking-wide uppercase"
                    style={{ color: 'var(--asosiy-matn)' }}
                  >
                    {t(`${currentIndex + 1}-savol · ${currentQuestion.topic_title}`)}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {/* Savolni saqlash tugmasi */}
                    <button
                      type="button"
                      disabled={savingQuestionId === currentQuestion.id}
                      onClick={() => void handleToggleSave(currentQuestion.id)}
                      aria-pressed={savedIds.has(currentQuestion.id)}
                      className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors"
                      style={
                        savedIds.has(currentQuestion.id)
                          ? {
                              backgroundColor: 'var(--urgu-fon)',
                              borderColor: 'var(--urgu-chegara)',
                              color: 'var(--urgu)',
                            }
                          : {
                              backgroundColor: 'var(--fon)',
                              borderColor: 'var(--chegara)',
                              color: 'var(--matn-ikkinchi)',
                            }
                      }
                    >
                      {savingQuestionId === currentQuestion.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Bookmark
                          className="h-3.5 w-3.5"
                          fill={savedIds.has(currentQuestion.id) ? 'currentColor' : 'none'}
                        />
                      )}
                      <span>
                        {savedIds.has(currentQuestion.id) ? t('Saqlangan') : t('Saqlash')}
                      </span>
                    </button>
                  </div>
                </div>

                {saveFeedbackError && (
                  <p className="text-xs font-medium" style={{ color: 'var(--xato)' }}>
                    {t(saveFeedbackError)}
                  </p>
                )}

                <h1 className="text-lg leading-[1.35] font-bold sm:text-2xl sm:leading-[1.3]">
                  {t(currentQuestion.question_text)}
                </h1>
              </div>

              {/* Supabase Storage rasm yoki zaxira illyustratsiya */}
              {(currentQuestion.image_url || currentQuestion.illustration_key) && (
                <QuestionImage
                  imageUrl={currentQuestion.image_url}
                  illustrationKey={currentQuestion.illustration_key}
                  alt={t(currentQuestion.topic_title)}
                  theme={theme}
                  fallbackLabel={t("Rasmni yuklab bo'lmadi")}
                />
              )}

              {/* Javob variantlari */}
              <div
                className="flex flex-col gap-3"
                role="radiogroup"
                aria-label={t('Javob variantlari')}
              >
                {currentQuestion.question_options.map((option, optionIdx) => {
                  const isSelected = currentSelectedOptionId === option.id;
                  const isOptionCorrect =
                    showLearningFeedback && currentFeedback?.correct_option_id === option.id;
                  const isChecking = checkingQuestionId === currentQuestion.id && isSelected;
                  const fnKeyLabel = `F${optionIdx + 1}`;

                  let cardStyle: React.CSSProperties;
                  let badgeStyle: React.CSSProperties;

                  if (showLearningFeedback) {
                    if (isOptionCorrect) {
                      cardStyle = {
                        backgroundColor: 'var(--muvaffaqiyat-fon)',
                        borderColor: 'var(--muvaffaqiyat-chegara)',
                      };
                      badgeStyle = {
                        backgroundColor: 'var(--muvaffaqiyat)',
                        color: '#FFFFFF',
                      };
                    } else if (isSelected) {
                      cardStyle = {
                        backgroundColor: 'var(--xato-fon)',
                        borderColor: 'var(--xato-chegara)',
                      };
                      badgeStyle = {
                        backgroundColor: 'var(--xato)',
                        color: '#FFFFFF',
                      };
                    } else {
                      cardStyle = {
                        backgroundColor: 'var(--sirt)',
                        borderColor: 'var(--chegara)',
                        opacity: 0.72,
                      };
                      badgeStyle = {
                        backgroundColor: 'var(--fon)',
                        color: 'var(--matn-ikkinchi)',
                        border: '1px solid var(--chegara)',
                      };
                    }
                  } else if (currentExamResult !== undefined) {
                    if (isSelected && currentExamResult) {
                      cardStyle = {
                        backgroundColor: 'var(--muvaffaqiyat-fon)',
                        borderColor: 'var(--muvaffaqiyat-chegara)',
                      };
                      badgeStyle = {
                        backgroundColor: 'var(--muvaffaqiyat)',
                        color: '#FFFFFF',
                      };
                    } else if (isSelected && !currentExamResult) {
                      cardStyle = {
                        backgroundColor: 'var(--xato-fon)',
                        borderColor: 'var(--xato-chegara)',
                      };
                      badgeStyle = {
                        backgroundColor: 'var(--xato)',
                        color: '#FFFFFF',
                      };
                    } else {
                      cardStyle = {
                        backgroundColor: 'var(--sirt)',
                        borderColor: 'var(--chegara)',
                        opacity: 0.72,
                      };
                      badgeStyle = {
                        backgroundColor: 'var(--fon)',
                        color: 'var(--matn-ikkinchi)',
                        border: '1px solid var(--chegara)',
                      };
                    }
                  } else if (isSelected) {
                    cardStyle = {
                      backgroundColor: 'var(--asosiy-yumshoq)',
                      borderColor: 'var(--asosiy)',
                      boxShadow: 'var(--soya-faol)',
                    };
                    badgeStyle = {
                      backgroundColor: 'var(--asosiy)',
                      color: '#FFFFFF',
                    };
                  } else {
                    cardStyle = {
                      backgroundColor: 'var(--sirt)',
                      borderColor: 'var(--chegara)',
                    };
                    badgeStyle = {
                      backgroundColor: 'var(--fon)',
                      color: 'var(--matn-ikkinchi)',
                      border: '1px solid var(--chegara)',
                    };
                  }

                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={isCurrentQuestionLocked || checkingQuestionId === currentQuestion.id}
                      onClick={() => void handleSelectOption(currentQuestion.id, option.id)}
                      className={`flex min-h-[54px] w-full items-center gap-3.5 rounded-xl border-[1.5px] px-4 py-3 text-left transition-all ${
                        isCurrentQuestionLocked ? 'cursor-default' : 'cursor-pointer'
                      }`}
                      style={cardStyle}
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold"
                        style={badgeStyle}
                      >
                        {option.option_label}
                      </span>
                      <span className="flex-1 text-[15px] leading-snug font-medium sm:text-base">
                        {t(option.option_text)}
                      </span>
                      <kbd
                        className="hidden shrink-0 rounded-md border px-1.5 py-0.5 font-mono text-[11px] font-semibold sm:inline-flex"
                        style={{
                          backgroundColor: 'var(--fon)',
                          borderColor: 'var(--chegara)',
                          color: 'var(--matn-ikkinchi)',
                        }}
                      >
                        {fnKeyLabel}
                      </kbd>
                      {isChecking && (
                        <Loader2
                          className="h-5 w-5 shrink-0 animate-spin"
                          style={{ color: 'var(--asosiy-matn)' }}
                        />
                      )}
                      {showLearningFeedback && isOptionCorrect && (
                        <CheckCircle2
                          className="h-5 w-5 shrink-0"
                          style={{ color: 'var(--muvaffaqiyat)' }}
                        />
                      )}
                      {showLearningFeedback && isSelected && !isOptionCorrect && (
                        <XCircle className="h-5 w-5 shrink-0" style={{ color: 'var(--xato)' }} />
                      )}
                      {currentExamResult !== undefined && isSelected && currentExamResult && (
                        <CheckCircle2
                          className="h-5 w-5 shrink-0"
                          style={{ color: 'var(--muvaffaqiyat)' }}
                        />
                      )}
                      {currentExamResult !== undefined && isSelected && !currentExamResult && (
                        <XCircle className="h-5 w-5 shrink-0" style={{ color: 'var(--xato)' }} />
                      )}
                      {!isCurrentQuestionLocked && !isChecking && isSelected && (
                        <CheckCircle2
                          className="h-5 w-5 shrink-0"
                          style={{ color: 'var(--asosiy-matn)' }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* O'rganish rejimida serverdan kelgan YHQ qoida izohi bloki */}
              {showLearningFeedback && currentFeedback && (
                <div
                  className="rounded-xl border border-l-4 p-4"
                  style={{
                    backgroundColor: 'var(--urgu-fon)',
                    borderColor: 'var(--urgu-chegara)',
                    borderLeftColor: 'var(--urgu)',
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      className="flex items-center gap-2 text-sm font-bold"
                      style={{ color: 'var(--urgu)' }}
                    >
                      <Lightbulb className="h-4 w-4 shrink-0" />
                      <span>{t("Nega aynan bu javob to'g'ri?")}</span>
                    </div>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-bold"
                      style={
                        currentFeedback.is_correct
                          ? {
                              backgroundColor: 'var(--muvaffaqiyat-fon)',
                              color: 'var(--muvaffaqiyat)',
                            }
                          : {
                              backgroundColor: 'var(--xato-fon)',
                              color: 'var(--xato)',
                            }
                      }
                    >
                      {currentFeedback.is_correct ? t("To'g'ri javob!") : t("Noto'g'ri javob")}
                    </span>
                  </div>

                  <p className="mt-2 text-sm leading-relaxed sm:text-[15px]">
                    {t(currentFeedback.explanation_text)}
                  </p>
                  <p
                    className="mt-2 text-xs font-medium"
                    style={{ color: 'var(--matn-ikkinchi)' }}
                  >
                    {t(`Manba: ${currentFeedback.rule_reference}`)}
                  </p>
                </div>
              )}

              {/* Savol tagida "Xato haqida xabar berish" tugmasi (dizayn-tz.md 3-ekran) */}
              <div
                className="flex items-center justify-between border-t pt-3"
                style={{ borderColor: 'var(--chegara)' }}
              >
                <span className="text-xs" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t("Savolda xatolik ko'rdingizmi?")}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setReportTarget({
                      id: currentQuestion.id,
                      label: `${currentIndex + 1}-savol · ${currentQuestion.topic_title}`,
                    })
                  }
                  className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors"
                  style={{
                    backgroundColor: 'var(--fon)',
                    borderColor: 'var(--chegara)',
                    color: 'var(--matn-ikkinchi)',
                  }}
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>{t('Xato haqida xabar berish')}</span>
                </button>
              </div>
            </section>

            {/* Pastki boshqaruv tugmalari */}
            <div className="mt-auto flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
              <div className="grid grid-cols-2 gap-2.5 sm:flex">
                <button
                  type="button"
                  disabled={currentIndex === 0 || submitting}
                  onClick={() => goToIndex(currentIndex - 1)}
                  className="btn-secondary inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold"
                >
                  <ChevronLeft className="h-4 w-4" />
                  {t('Oldingi')}
                </button>
                <button
                  type="button"
                  disabled={currentIndex >= questions.length - 1 || submitting}
                  onClick={() => goToIndex(currentIndex + 1)}
                  className="btn-secondary inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold"
                >
                  {t('Keyingi')}
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!allAnswered || submitting}
                onClick={() => void handleFinish(false)}
                className="btn-primary inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-6 text-base font-semibold sm:w-auto"
                title={
                  allAnswered
                    ? t("Javoblarni serverda tekshirish va natijani ko'rish")
                    : t('Yakunlash uchun barcha savollarga javob belgilang')
                }
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t('Tekshirilmoqda...')}
                  </>
                ) : allAnswered ? (
                  t('Testni yakunlash')
                ) : (
                  t(`Testni yakunlash (${answeredCount}/${questions.length})`)
                )}
              </button>
            </div>
          </>
        )}
      </main>

      {/* O'quv simulyatori eslatmasi (DESIGN.md) */}
      <footer className="mx-auto w-full max-w-[760px] px-4 pb-5 pt-1 text-center">
        <p className="text-[11px]" style={{ color: 'var(--matn-ikkinchi)' }}>
          {t("Bu rasmiy davlat imtihoni emas — o'quv simulyatori.")}
        </p>
      </footer>

      {/* Chiqish / Tugallanmagan tasdiqlash oynasi */}
      {showExitModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(17, 22, 31, 0.6)' }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="exit-modal-title"
          onClick={() => {
            if (!abandoning) setShowExitModal(false);
          }}
        >
          <div
            className="surface-card flex w-full max-w-[460px] flex-col gap-4 rounded-2xl p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: 'var(--urgu-fon)',
                    color: 'var(--urgu)',
                  }}
                >
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <h2 id="exit-modal-title" className="text-lg font-extrabold">
                  {isLearning ? t("Mashqdan chiqasizmi?") : t("Imtihondan chiqasizmi?")}
                </h2>
              </div>
              <button
                type="button"
                disabled={abandoning}
                onClick={() => setShowExitModal(false)}
                className="btn-secondary flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl"
                aria-label={t('Yopish')}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-sm leading-relaxed" style={{ color: 'var(--matn-ikkinchi)' }}>
              {isLearning
                ? t(
                    "\"Saqlab chiqish\" ni tanlasangiz, keyinroq aynan shu savoldan davom ettira olasiz. \"To'xtatish\" esa mashqni tugallanmagan deb yopadi."
                  )
                : t(
                    "\"Keyinroq davom ettirish\" ni tanlasangiz, vaqt tugaguncha qaytib davom ettira olasiz (vaqt o'tsa avtomatik yakunlanadi). \"Imtihonni to'xtatish\" esa urinishni \"Tugallanmagan\" deb saqlaydi va umumiy foizingizga ta'sir qilmaydi."
                  )}
            </p>

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                disabled={abandoning}
                onClick={() => setShowExitModal(false)}
                className="btn-primary inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-xl px-4 text-sm font-semibold"
              >
                {isLearning ? t("O'rganishga qaytish") : t('Imtihonga qaytish')}
              </button>

              <button
                type="button"
                disabled={abandoning}
                onClick={handlePauseAndLeave}
                className="btn-secondary inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-xl px-4 text-sm font-semibold"
              >
                {isLearning ? t('Saqlab chiqish (keyin davom etaman)') : t('Keyinroq davom ettirish')}
              </button>

              <button
                type="button"
                disabled={abandoning}
                onClick={() => void handleAbandonAndLeave()}
                className="btn-secondary inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold"
                style={{ color: 'var(--xato)' }}
              >
                {abandoning && <Loader2 className="h-4 w-4 animate-spin" />}
                {isLearning
                  ? t("Mashqni to'xtatish (Tugallanmagan)")
                  : t("Imtihonni to'xtatish (Tugallanmagan)")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Xato haqida xabar berish oynasi */}
      {reportTarget && (
        <QuestionReportModal
          questionId={reportTarget.id}
          questionLabel={reportTarget.label}
          onClose={() => setReportTarget(null)}
        />
      )}
    </div>
  );
}
