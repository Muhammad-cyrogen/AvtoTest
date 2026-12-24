import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lightbulb,
  Loader2,
  Moon,
  RefreshCw,
  Sun,
  X,
  XCircle,
} from 'lucide-react';
import { ScriptSwitcher } from '../components/Header';
import { QuestionImage } from '../components/QuestionImage';
import { useScript } from '../context/ScriptContext';
import type { ThemeMode } from '../hooks/useTheme';
import { fetchQuestionsForConfig, saveTestAttempt } from '../services/quizService';
import { fetchSavedQuestionIds, toggleSavedQuestion } from '../services/savedService';
import type { AttemptAnswerPayload, Question, QuizConfig, QuizResultData } from '../types/quiz';

interface QuizPageProps {
  config: QuizConfig;
  theme: ThemeMode;
  isGuest?: boolean;
  guestRemainingQuestions?: number | null;
  onToggleTheme: () => void;
  onExit: () => void;
  onFinish: (result: QuizResultData) => void;
  onSavedChange: () => void;
}

function formatSeconds(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function QuizPage({
  config,
  theme,
  isGuest = false,
  guestRemainingQuestions = null,
  onToggleTheme,
  onExit,
  onFinish,
  onSavedChange,
}: QuizPageProps) {
  const { t } = useScript();
  const isLearning = config.mode === 'learning';

  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionIds, setSelectedOptionIds] = useState<Record<string, string>>({});
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [savingQuestionId, setSavingQuestionId] = useState<string | null>(null);
  const [saveFeedbackError, setSaveFeedbackError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const startTimeRef = useRef<number>(Date.now());

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSaveFeedbackError(null);
    try {
      const [loaded, savedList] = await Promise.all([
        fetchQuestionsForConfig(config),
        fetchSavedQuestionIds().catch(() => [] as string[]),
      ]);
      let sessionQuestions = loaded;
      if (isGuest) {
        if (config.mode === 'exam' && sessionQuestions.length > 20) {
          sessionQuestions = sessionQuestions.slice(0, 20);
        } else if (
          config.mode !== 'exam' &&
          typeof guestRemainingQuestions === 'number' &&
          guestRemainingQuestions > 0 &&
          sessionQuestions.length > guestRemainingQuestions
        ) {
          sessionQuestions = sessionQuestions.slice(0, guestRemainingQuestions);
        }
      }
      setQuestions(sessionQuestions);
      setSavedIds(new Set(savedList));
      setCurrentIndex(0);
      setSelectedOptionIds({});
      startTimeRef.current = Date.now();
      setElapsedSeconds(0);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Savollarni yuklab bo'lmadi. Internetni tekshirib, qayta urinib ko'ring."
      );
    } finally {
      setLoading(false);
    }
  }, [config, guestRemainingQuestions, isGuest]);

  useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  useEffect(() => {
    if (loading || error || questions.length === 0) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [loading, error, questions.length]);

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(selectedOptionIds).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;
  const progressPercent =
    questions.length > 0 ? Math.round(((currentIndex + 1) / questions.length) * 100) : 0;

  const currentSelectedOptionId = currentQuestion
    ? selectedOptionIds[currentQuestion.id]
    : undefined;
  const currentSelectedOption = currentQuestion?.question_options.find(
    (opt) => opt.id === currentSelectedOptionId
  );
  const isCurrentAnswered = Boolean(currentSelectedOptionId);
  const showLearningFeedback = isLearning && isCurrentAnswered;

  const handleSelectOption = (questionId: string, optionId: string) => {
    if (submitting) return;
    // O'rganish rejimida javob tanlangach izoh ochiladi, shuning uchun qayta o'zgartirilmaydi
    if (isLearning && selectedOptionIds[questionId]) return;

    setSelectedOptionIds((prev) => ({
      ...prev,
      [questionId]: optionId,
    }));
  };

  const handleToggleSave = async (questionId: string) => {
    if (savingQuestionId === questionId) return;
    const currentlySaved = savedIds.has(questionId);
    setSaveFeedbackError(null);
    setSavingQuestionId(questionId);

    // Optimist yangilash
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
      // Xato bo'lsa avvalgi holatga qaytaramiz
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

  const handleFinish = async () => {
    if (!allAnswered || submitting) return;
    setSubmitting(true);

    const answersPayload: AttemptAnswerPayload[] = [];
    let correctCount = 0;

    for (const q of questions) {
      const selectedId = selectedOptionIds[q.id];
      const chosenOption = q.question_options.find((opt) => opt.id === selectedId);
      const isCorrect = Boolean(chosenOption?.is_correct);
      if (isCorrect) correctCount += 1;

      answersPayload.push({
        question_id: q.id,
        selected_option_id: selectedId ?? '',
        selected_label: chosenOption?.option_label ?? '',
        is_correct: isCorrect,
      });
    }

    const totalQuestions = questions.length;
    const wrongCount = totalQuestions - correctCount;
    const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const passed = percentage >= 90 || (totalQuestions <= 10 && percentage >= 75);
    const durationSeconds = Math.max(1, Math.floor((Date.now() - startTimeRef.current) / 1000));

    let attemptId: string | null = null;
    let savedToSupabase = false;
    let saveError: string | null = null;

    try {
      attemptId = await saveTestAttempt({
        config,
        totalQuestions,
        correctCount,
        wrongCount,
        durationSeconds,
        passed,
        answers: answersPayload,
      });
      savedToSupabase = true;
    } catch (err) {
      saveError =
        err instanceof Error ? err.message : "Natijani bazaga yozishda xato yuz berdi.";
    } finally {
      setSubmitting(false);
    }

    onFinish({
      config,
      attemptId,
      savedToSupabase,
      saveError,
      totalQuestions,
      correctCount,
      wrongCount,
      percentage,
      durationSeconds,
      passed,
      questions,
      selectedOptionIds,
    });
  };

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
            onClick={onExit}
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
            <span
              className="hidden items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold tabular-nums sm:inline-flex"
              style={{
                backgroundColor: 'var(--fon)',
                borderColor: 'var(--chegara)',
                color: 'var(--matn-ikkinchi)',
              }}
            >
              <Clock className="h-3.5 w-3.5" />
              {formatSeconds(elapsedSeconds)}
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
                onClick={() => void loadQuestions()}
                className="btn-primary inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-5 text-sm font-semibold"
              >
                <RefreshCw className="h-4 w-4" />
                {t('Qayta urinish')}
              </button>
              <button
                type="button"
                onClick={onExit}
                className="btn-secondary inline-flex min-h-[44px] cursor-pointer items-center rounded-xl px-5 text-sm font-semibold"
              >
                {t('Orqaga qaytish')}
              </button>
            </div>
          </div>
        )}

        {/* Bo'sh ro'yxat holati */}
        {!loading && !error && questions.length === 0 && (
          <div className="surface-card flex flex-col items-center gap-3 rounded-2xl p-8 text-center">
            <BookOpen className="h-8 w-8" style={{ color: 'var(--matn-ikkinchi)' }} />
            <h2 className="text-lg font-bold">{t("Bu bo'limda savollar topilmadi")}</h2>
            <p className="max-w-[42ch] text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
              {t("Boshqa test turini tanlab mashqni davom ettiring.")}
            </p>
            <button
              type="button"
              onClick={onExit}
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
              <div className="flex items-center gap-2">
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
                  {isLearning ? t("O'rganish rejimi") : t('Imtihon rejimi')}
                </span>
                <span style={{ color: 'var(--matn-ikkinchi)' }}>{t(config.title)}</span>
              </div>
              <span style={{ color: 'var(--matn-ikkinchi)' }}>
                {t(`Belgilandi: ${answeredCount} / ${questions.length}`)}
              </span>
            </div>

            {/* Savol raqamlari qatori (DESIGN.md) */}
            <nav
              aria-label={t("Savollar ro'yxati")}
              className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
            >
              {questions.map((q, idx) => {
                const isActive = idx === currentIndex;
                const chosenId = selectedOptionIds[q.id];
                const isAnswered = Boolean(chosenId);
                const chosenOption = isAnswered
                  ? q.question_options.find((o) => o.id === chosenId)
                  : undefined;

                let style: React.CSSProperties;
                if (isActive) {
                  style = {
                    backgroundColor: 'var(--asosiy)',
                    borderColor: 'var(--asosiy)',
                    color: '#FFFFFF',
                  };
                } else if (isLearning && isAnswered && chosenOption) {
                  style = chosenOption.is_correct
                    ? {
                        backgroundColor: 'var(--muvaffaqiyat-fon)',
                        borderColor: 'var(--muvaffaqiyat-chegara)',
                        color: 'var(--muvaffaqiyat)',
                      }
                    : {
                        backgroundColor: 'var(--xato-fon)',
                        borderColor: 'var(--xato-chegara)',
                        color: 'var(--xato)',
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
                    onClick={() => setCurrentIndex(idx)}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border text-xs font-bold tabular-nums transition-colors sm:h-9 sm:w-9 sm:text-sm"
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
                {currentQuestion.question_options.map((option) => {
                  const isSelected = currentSelectedOptionId === option.id;
                  const isOptionCorrect = option.is_correct;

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
                      disabled={showLearningFeedback}
                      onClick={() => handleSelectOption(currentQuestion.id, option.id)}
                      className={`flex min-h-[54px] w-full items-center gap-3.5 rounded-xl border-[1.5px] px-4 py-3 text-left transition-all ${
                        showLearningFeedback ? 'cursor-default' : 'cursor-pointer'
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
                      {showLearningFeedback && isOptionCorrect && (
                        <CheckCircle2
                          className="h-5 w-5 shrink-0"
                          style={{ color: 'var(--muvaffaqiyat)' }}
                        />
                      )}
                      {showLearningFeedback && isSelected && !isOptionCorrect && (
                        <XCircle className="h-5 w-5 shrink-0" style={{ color: 'var(--xato)' }} />
                      )}
                      {!showLearningFeedback && isSelected && (
                        <CheckCircle2
                          className="h-5 w-5 shrink-0"
                          style={{ color: 'var(--asosiy-matn)' }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* O'rganish rejimida darhol ochiladigan YHQ qoida izohi bloki */}
              {showLearningFeedback && (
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
                        currentSelectedOption?.is_correct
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
                      {currentSelectedOption?.is_correct
                        ? t("To'g'ri javob!")
                        : t("Noto'g'ri javob")}
                    </span>
                  </div>

                  <p className="mt-2 text-sm leading-relaxed sm:text-[15px]">
                    {t(currentQuestion.explanation_text)}
                  </p>
                  <p
                    className="mt-2 text-xs font-medium"
                    style={{ color: 'var(--matn-ikkinchi)' }}
                  >
                    {t(`Manba: ${currentQuestion.rule_reference}`)}
                  </p>
                </div>
              )}
            </section>

            {/* Pastki boshqaruv tugmalari */}
            <div className="mt-auto flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
              <div className="grid grid-cols-2 gap-2.5 sm:flex">
                <button
                  type="button"
                  disabled={currentIndex === 0 || submitting}
                  onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                  className="btn-secondary inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold"
                >
                  <ChevronLeft className="h-4 w-4" />
                  {t('Oldingi')}
                </button>
                <button
                  type="button"
                  disabled={currentIndex >= questions.length - 1 || submitting}
                  onClick={() =>
                    setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))
                  }
                  className="btn-secondary inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold"
                >
                  {t('Keyingi')}
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!allAnswered || submitting}
                onClick={() => void handleFinish()}
                className="btn-primary inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-6 text-base font-semibold sm:w-auto"
                title={
                  allAnswered
                    ? t("Javoblarni saqlash va natijani ko'rish")
                    : t('Yakunlash uchun barcha savollarga javob belgilang')
                }
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t('Saqlanmoqda...')}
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
    </div>
  );
}
