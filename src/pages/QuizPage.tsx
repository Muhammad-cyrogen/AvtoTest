import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Moon,
  RefreshCw,
  Sun,
  X,
} from 'lucide-react';
import { CrossroadsIllustration } from '../components/CrossroadsIllustration';
import type { ThemeMode } from '../hooks/useTheme';
import { fetchSprint1Questions, saveTestAttempt } from '../services/quizService';
import type { AttemptAnswerPayload, Question, QuizResultData } from '../types/quiz';

interface QuizPageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onExit: () => void;
  onFinish: (result: QuizResultData) => void;
}

export function QuizPage({ theme, onToggleTheme, onExit, onFinish }: QuizPageProps) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionIds, setSelectedOptionIds] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const loaded = await fetchSprint1Questions();
      setQuestions(loaded);
      setCurrentIndex(0);
      setSelectedOptionIds({});
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Savollarni yuklab bo'lmadi. Internetni tekshirib, qayta urinib ko'ring."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(selectedOptionIds).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;
  const progressPercent =
    questions.length > 0 ? Math.round(((currentIndex + 1) / questions.length) * 100) : 0;

  const handleSelectOption = (questionId: string, optionId: string) => {
    if (submitting) return;
    setSelectedOptionIds((prev) => ({
      ...prev,
      [questionId]: optionId,
    }));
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

    let attemptId: string | null = null;
    let savedToSupabase = false;
    let saveError: string | null = null;

    try {
      attemptId = await saveTestAttempt({
        totalQuestions,
        correctCount,
        wrongCount,
        answers: answersPayload,
      });
      savedToSupabase = true;
    } catch (err) {
      saveError =
        err instanceof Error
          ? err.message
          : "Natijani bazaga yozishda xato yuz berdi.";
    } finally {
      setSubmitting(false);
    }

    onFinish({
      attemptId,
      savedToSupabase,
      saveError,
      totalQuestions,
      correctCount,
      wrongCount,
      percentage,
      questions,
      selectedOptionIds,
    });
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* Chalg'itmaydigan yuqori holat satri */}
      <header
        className="sticky top-0 z-20 h-16 border-b"
        style={{
          backgroundColor: 'var(--sirt)',
          borderColor: 'var(--chegara)',
        }}
      >
        <div className="mx-auto flex h-full w-full max-w-[760px] items-center justify-between gap-3 px-4">
          <button
            type="button"
            onClick={onExit}
            className="btn-secondary inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-sm font-semibold"
          >
            <X className="h-4 w-4" />
            <span>Chiqish</span>
          </button>

          <div className="flex flex-1 items-center gap-3 px-1">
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
            <span className="shrink-0 text-sm font-semibold tabular-nums">
              {questions.length > 0 ? `${currentIndex + 1} / ${questions.length}` : '0 / 0'}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? "Yorug' temaga o'tish" : "Tungi temaga o'tish"}
            className="btn-secondary flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl"
          >
            {theme === 'dark' ? (
              <Sun className="h-[18px] w-[18px]" style={{ color: 'var(--urgu)' }} />
            ) : (
              <Moon className="h-[18px] w-[18px]" style={{ color: 'var(--matn)' }} />
            )}
          </button>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[760px] flex-1 flex-col gap-5 px-4 py-6">
        {/* Yuklanmoqda holati (skelet) */}
        {loading && (
          <div className="surface-card flex flex-col gap-4 rounded-2xl p-5 sm:p-6">
            <div
              className="h-4 w-40 animate-pulse rounded-md"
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
              Savollar Supabase bazasidan yuklanmoqda...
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
                  Savollarni yuklab bo&apos;lmadi
                </h2>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--matn)' }}>
                  {error}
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
                Qayta urinish
              </button>
              <button
                type="button"
                onClick={onExit}
                className="btn-secondary inline-flex min-h-[44px] cursor-pointer items-center rounded-xl px-5 text-sm font-semibold"
              >
                Bosh sahifaga
              </button>
            </div>
          </div>
        )}

        {/* Asosiy savol ekrani */}
        {!loading && !error && currentQuestion && (
          <>
            {/* Savol raqamlari navigatsiyasi */}
            <nav
              aria-label="Savollar ro'yxati"
              className="flex flex-wrap items-center justify-center gap-2"
            >
              {questions.map((q, idx) => {
                const isActive = idx === currentIndex;
                const isAnswered = Boolean(selectedOptionIds[q.id]);

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border text-sm font-bold tabular-nums transition-colors"
                    style={
                      isActive
                        ? {
                            backgroundColor: 'var(--asosiy)',
                            borderColor: 'var(--asosiy)',
                            color: '#FFFFFF',
                          }
                        : isAnswered
                          ? {
                              backgroundColor: 'var(--asosiy-yumshoq)',
                              borderColor: 'var(--asosiy)',
                              color: 'var(--asosiy-matn)',
                            }
                          : {
                              backgroundColor: 'var(--sirt)',
                              borderColor: 'var(--chegara)',
                              color: 'var(--matn-ikkinchi)',
                            }
                    }
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </nav>

            {/* Savol kartasi */}
            <section className="surface-card flex flex-col gap-5 rounded-2xl p-5 sm:p-7">
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="text-xs font-bold tracking-wide uppercase"
                    style={{ color: 'var(--asosiy-matn)' }}
                  >
                    {currentIndex + 1}-savol · {currentQuestion.topic_title}
                  </span>
                  <span className="text-xs font-medium" style={{ color: 'var(--matn-ikkinchi)' }}>
                    Belgilandi: {answeredCount} / {questions.length}
                  </span>
                </div>

                <h1 className="text-lg leading-[1.35] font-bold sm:text-2xl sm:leading-[1.3]">
                  {currentQuestion.question_text}
                </h1>
              </div>

              {currentQuestion.illustration_key === 'equal_crossroads' && (
                <CrossroadsIllustration theme={theme} />
              )}

              {/* Javob variantlari */}
              <div className="flex flex-col gap-3" role="radiogroup" aria-label="Javob variantlari">
                {currentQuestion.question_options.map((option) => {
                  const isSelected = selectedOptionIds[currentQuestion.id] === option.id;

                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => handleSelectOption(currentQuestion.id, option.id)}
                      className="flex min-h-[54px] w-full cursor-pointer items-center gap-3.5 rounded-xl border-[1.5px] px-4 py-3 text-left transition-all"
                      style={
                        isSelected
                          ? {
                              backgroundColor: 'var(--asosiy-yumshoq)',
                              borderColor: 'var(--asosiy)',
                              boxShadow: 'var(--soya-faol)',
                            }
                          : {
                              backgroundColor: 'var(--sirt)',
                              borderColor: 'var(--chegara)',
                            }
                      }
                    >
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold"
                        style={
                          isSelected
                            ? {
                                backgroundColor: 'var(--asosiy)',
                                color: '#FFFFFF',
                              }
                            : {
                                backgroundColor: 'var(--fon)',
                                color: 'var(--matn-ikkinchi)',
                                border: '1px solid var(--chegara)',
                              }
                        }
                      >
                        {option.option_label}
                      </span>
                      <span className="flex-1 text-[15px] leading-snug font-medium sm:text-base">
                        {option.option_text}
                      </span>
                      {isSelected && (
                        <CheckCircle2
                          className="h-5 w-5 shrink-0"
                          style={{ color: 'var(--asosiy-matn)' }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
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
                  Oldingi
                </button>
                <button
                  type="button"
                  disabled={currentIndex >= questions.length - 1 || submitting}
                  onClick={() =>
                    setCurrentIndex((prev) => Math.min(questions.length - 1, prev + 1))
                  }
                  className="btn-secondary inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold"
                >
                  Keyingi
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
                    ? 'Javoblarni saqlash va natijani ko\'rish'
                    : "Yakunlash uchun barcha savollarga javob belgilang"
                }
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saqlanmoqda...
                  </>
                ) : allAnswered ? (
                  'Testni yakunlash'
                ) : (
                  `Testni yakunlash (${answeredCount}/${questions.length})`
                )}
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
