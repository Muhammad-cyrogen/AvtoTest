import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Clock,
  Database,
  Flag,
  Home,
  Lightbulb,
  Loader2,
  RotateCcw,
  Target,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { QuestionImage } from '../components/QuestionImage';
import { QuestionReportModal } from '../components/QuestionReportModal';
import { useScript } from '../context/ScriptContext';
import type { ThemeMode } from '../hooks/useTheme';
import { fetchSavedQuestionIds, toggleSavedQuestion } from '../services/savedService';
import type { QuizResultData } from '../types/quiz';

interface ResultPageProps {
  result: QuizResultData;
  theme: ThemeMode;
  isAuthenticated: boolean;
  onRetry: () => void;
  onPracticeMistakes: (wrongQuestionIds: string[]) => void;
  onGoHome: () => void;
  onOpenAuth: (mode?: 'signin' | 'signup') => void;
  onSavedChange: () => void;
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function ResultPage({
  result,
  theme,
  isAuthenticated,
  onRetry,
  onPracticeMistakes,
  onGoHome,
  onOpenAuth,
  onSavedChange,
}: ResultPageProps) {
  const { t } = useScript();
  const [filter, setFilter] = useState<'all' | 'wrong'>('all');
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [savingId, setSavingId] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<{ id: string; label: string } | null>(null);

  useEffect(() => {
    void fetchSavedQuestionIds()
      .then((ids) => setSavedIds(new Set(ids)))
      .catch(() => {
        // ixtiyoriy
      });
  }, []);

  const isIncomplete = result.status === 'tugallanmagan';

  const wrongQuestionIds = result.questions
    .filter((q) => {
      const selectedId = result.selectedOptionIds[q.id];
      const selectedOption = q.question_options.find((o) => o.id === selectedId);
      return !selectedOption?.is_correct;
    })
    .map((q) => q.id);

  const filteredQuestions = result.questions.filter((q) => {
    if (filter === 'all') return true;
    return wrongQuestionIds.includes(q.id);
  });

  const handleToggleSave = async (questionId: string) => {
    if (savingId === questionId) return;
    const currentlySaved = savedIds.has(questionId);
    setSavingId(questionId);

    setSavedIds((prev) => {
      const next = new Set(prev);
      if (currentlySaved) next.delete(questionId);
      else next.add(questionId);
      return next;
    });

    try {
      await toggleSavedQuestion(questionId, currentlySaved);
      onSavedChange();
    } catch {
      setSavedIds((prev) => {
        const next = new Set(prev);
        if (currentlySaved) next.add(questionId);
        else next.delete(questionId);
        return next;
      });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Vaqt tugagan bo'lsa aniq eslatma */}
      {result.timedOut && (
        <div
          className="flex items-start gap-2.5 rounded-2xl border border-l-4 p-4 text-sm"
          style={{
            backgroundColor: 'var(--urgu-fon)',
            borderColor: 'var(--urgu-chegara)',
            borderLeftColor: 'var(--urgu)',
          }}
        >
          <Clock className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--urgu)' }} />
          <div>
            <p className="font-bold" style={{ color: 'var(--urgu)' }}>
              {t('Imtihon vaqti tugadi')}
            </p>
            <p className="mt-0.5 text-xs sm:text-sm">
              {t(
                "Ajratilgan vaqt nolga tushgani sababli test avtomatik yakunlandi va belgilangan javoblaringiz serverda tekshirildi."
              )}
            </p>
          </div>
        </div>
      )}

      {/* Yakuniy natija kartasi */}
      <section className="surface-card flex flex-col gap-5 rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold"
                style={
                  isIncomplete
                    ? {
                        backgroundColor: 'var(--urgu-fon)',
                        color: 'var(--urgu)',
                      }
                    : result.passed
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
                {isIncomplete ? (
                  <AlertTriangle className="h-4 w-4" />
                ) : result.passed ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                {isIncomplete
                  ? t('Tugallanmagan urinish')
                  : result.passed
                    ? t("Testdan muvaffaqiyatli o'tdingiz!")
                    : t('Yana bir bor mashq qiling')}
              </span>

              <span
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums"
                style={{
                  backgroundColor: 'var(--fon)',
                  borderColor: 'var(--chegara)',
                  color: 'var(--matn-ikkinchi)',
                }}
              >
                <Clock className="h-3.5 w-3.5" />
                {formatDuration(result.durationSeconds)}
              </span>

              {result.passThreshold && !isIncomplete && (
                <span
                  className="inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums"
                  style={{
                    backgroundColor: 'var(--fon)',
                    borderColor: 'var(--chegara)',
                    color: 'var(--matn-ikkinchi)',
                  }}
                >
                  {t(`O'tish chegarasi: ${result.passThreshold}/${result.totalQuestions}`)}
                </span>
              )}
            </div>

            <h1 className="text-[28px] leading-tight font-extrabold tabular-nums sm:text-[32px]">
              {isIncomplete
                ? t(`Chala to'xtatilgan (${Object.keys(result.selectedOptionIds).length}/${result.totalQuestions})`)
                : `${result.correctCount} / ${result.totalQuestions} (${result.percentage}%)`}
            </h1>

            <p className="text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
              {t(
                `${result.config.title} · ${
                  result.config.mode === 'learning'
                    ? "O'rganish rejimi"
                    : result.config.examSubtype === 'custom'
                      ? 'Erkin imtihon'
                      : 'Rasmiy imtihon'
                }`
              )}
            </p>
          </div>

          {/* To'g'ri / Noto'g'ri ko'rsatkichlari */}
          {!isIncomplete && (
            <div className="grid grid-cols-2 gap-3 sm:w-[280px]">
              <div
                className="rounded-xl border p-4 text-center"
                style={{
                  backgroundColor: 'var(--muvaffaqiyat-fon)',
                  borderColor: 'var(--muvaffaqiyat-chegara)',
                }}
              >
                <div
                  className="font-[Nunito] text-2xl font-extrabold tabular-nums"
                  style={{ color: 'var(--muvaffaqiyat)' }}
                >
                  {result.correctCount}
                </div>
                <div className="text-xs font-semibold" style={{ color: 'var(--muvaffaqiyat)' }}>
                  {t("To'g'ri javob")}
                </div>
              </div>

              <div
                className="rounded-xl border p-4 text-center"
                style={{
                  backgroundColor: 'var(--xato-fon)',
                  borderColor: 'var(--xato-chegara)',
                }}
              >
                <div
                  className="font-[Nunito] text-2xl font-extrabold tabular-nums"
                  style={{ color: 'var(--xato)' }}
                >
                  {result.wrongCount}
                </div>
                <div className="text-xs font-semibold" style={{ color: 'var(--xato)' }}>
                  {t("Noto'g'ri javob")}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Tugallanmagan eslatmasi yoki Supabase saqlash holati */}
        {isIncomplete ? (
          <div
            className="flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm"
            style={{
              backgroundColor: 'var(--urgu-fon)',
              borderColor: 'var(--urgu-chegara)',
            }}
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--urgu)' }} />
            <span>
              {t(
                "Bu urinish yakuniga yetmay bekor qilingan. U tarixingizda saqlanadi, lekin umumiy muvaffaqiyat foizingizga ta'sir qilmaydi."
              )}
            </span>
          </div>
        ) : result.savedToSupabase ? (
          <div
            className="flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm"
            style={{
              backgroundColor: 'var(--fon)',
              borderColor: 'var(--chegara)',
              color: 'var(--matn-ikkinchi)',
            }}
          >
            <Database className="h-4 w-4 shrink-0" style={{ color: 'var(--muvaffaqiyat)' }} />
            <span>
              {t('Natija serverda tekshirildi va Supabase bazasiga saqlandi')}
              {result.attemptId ? ` (ID: ${result.attemptId.slice(0, 8)}...)` : ''}.
            </span>
          </div>
        ) : (
          <div
            className="flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm"
            style={{
              backgroundColor: 'var(--xato-fon)',
              borderColor: 'var(--xato-chegara)',
            }}
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--xato)' }} />
            <div>
              <span className="font-semibold" style={{ color: 'var(--xato)' }}>
                {t('Bazaga saqlanmadi:')}{' '}
              </span>
              <span>{t(result.saveError ?? "Noma'lum xato.")}</span>
            </div>
          </div>
        )}

        {/* Mehmon uchun ro'yxatdan o'tish chaqiruvi (dizayn-tz.md 4-ekran) */}
        {!isAuthenticated && (
          <div
            className="flex flex-col justify-between gap-3 rounded-xl border border-l-4 p-4 sm:flex-row sm:items-center"
            style={{
              backgroundColor: 'var(--urgu-fon)',
              borderColor: 'var(--urgu-chegara)',
              borderLeftColor: 'var(--urgu)',
            }}
          >
            <div className="text-sm leading-relaxed">
              <p className="font-bold" style={{ color: 'var(--urgu)' }}>
                {t("Natijalaringizni saqlab qolish uchun ro'yxatdan o'ting")}
              </p>
              <p className="mt-0.5 text-xs sm:text-sm">
                {t(
                  "Bepul hisob ochsangiz, ushbu test natijasi shaxsiy kabinetingizga o'tadi va cheksiz testlar ochiladi."
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="btn-secondary inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold"
            >
              <UserPlus className="h-4 w-4" style={{ color: 'var(--asosiy-matn)' }} />
              {t("Ro'yxatdan o'tish")}
            </button>
          </div>
        )}

        {/* Asosiy tugmalar (DESIGN.md: bitta asosiy amal) */}
        <div className="flex flex-col gap-3 sm:flex-row">
          {!isIncomplete && wrongQuestionIds.length > 0 ? (
            <>
              <button
                type="button"
                onClick={() => onPracticeMistakes(wrongQuestionIds)}
                className="btn-primary inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl px-6 text-base font-semibold"
              >
                <Target className="h-4 w-4" />
                {t(`Xatolar ustida ishlash (${wrongQuestionIds.length})`)}
              </button>
              <button
                type="button"
                onClick={onRetry}
                className="btn-secondary inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold"
              >
                <RotateCcw className="h-4 w-4" />
                {t('Qayta urinish')}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onRetry}
              className="btn-primary inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl px-6 text-base font-semibold"
            >
              <RotateCcw className="h-4 w-4" />
              {t('Qayta urinish')}
            </button>
          )}
          <button
            type="button"
            onClick={onGoHome}
            className="btn-secondary inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold"
          >
            <Home className="h-4 w-4" />
            {t('Bosh sahifaga')}
          </button>
        </div>
      </section>

      {/* Filtr tablari */}
      {result.questions.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="min-h-[40px] cursor-pointer rounded-full border px-4 text-sm font-semibold transition-colors"
              style={
                filter === 'all'
                  ? {
                      backgroundColor: 'var(--asosiy)',
                      borderColor: 'var(--asosiy)',
                      color: '#FFFFFF',
                    }
                  : {
                      backgroundColor: 'var(--sirt)',
                      borderColor: 'var(--chegara)',
                      color: 'var(--matn)',
                    }
              }
            >
              {t(`Barchasi (${result.questions.length})`)}
            </button>
            <button
              type="button"
              onClick={() => setFilter('wrong')}
              className="min-h-[40px] cursor-pointer rounded-full border px-4 text-sm font-semibold transition-colors"
              style={
                filter === 'wrong'
                  ? {
                      backgroundColor: 'var(--asosiy)',
                      borderColor: 'var(--asosiy)',
                      color: '#FFFFFF',
                    }
                  : {
                      backgroundColor: 'var(--sirt)',
                      borderColor: 'var(--chegara)',
                      color: 'var(--matn)',
                    }
              }
            >
              {t(`Faqat xatolar (${wrongQuestionIds.length})`)}
            </button>
          </div>

          <span className="text-xs font-medium" style={{ color: 'var(--matn-ikkinchi)' }}>
            {t('Har bir savol uchun YHQ izohi keltirilgan')}
          </span>
        </div>
      )}

      {/* Savollar tahlili */}
      {result.questions.length === 0 ? (
        <div className="surface-card flex flex-col items-center gap-2 rounded-2xl p-8 text-center">
          <AlertTriangle className="h-8 w-8" style={{ color: 'var(--matn-ikkinchi)' }} />
          <h2 className="text-lg font-bold">{t("Savollar tafsiloti mavjud emas")}</h2>
        </div>
      ) : filteredQuestions.length === 0 ? (
        <div className="surface-card flex flex-col items-center gap-2 rounded-2xl p-8 text-center">
          <CheckCircle2 className="h-8 w-8" style={{ color: 'var(--muvaffaqiyat)' }} />
          <h2 className="text-lg font-bold">
            {t("Xato qilingan savollar yo'q — ajoyib natija!")}
          </h2>
          <p className="text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
            {t('Barcha savollarning YHQ izohini ko\'rish uchun "Barchasi" bo\'limiga o\'ting.')}
          </p>
        </div>
      ) : (
        <section className="flex flex-col gap-4">
          {filteredQuestions.map((question, idx) => {
            const selectedId = result.selectedOptionIds[question.id];
            const selectedOption = question.question_options.find((o) => o.id === selectedId);
            const correctOption = question.question_options.find((o) => o.is_correct);
            const isCorrect = Boolean(selectedOption?.is_correct);
            const isSaved = savedIds.has(question.id);

            return (
              <article
                key={question.id}
                className="surface-card flex flex-col gap-4 rounded-2xl p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="text-xs font-bold tracking-wide uppercase"
                    style={{ color: isCorrect ? 'var(--muvaffaqiyat)' : 'var(--xato)' }}
                  >
                    {t(
                      `${idx + 1}-savol · ${isCorrect ? "To'g'ri javob" : "Noto'g'ri javob"} · ${question.topic_title}`
                    )}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={savingId === question.id}
                      onClick={() => void handleToggleSave(question.id)}
                      className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors"
                      style={
                        isSaved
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
                      {savingId === question.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Bookmark
                          className="h-3.5 w-3.5"
                          fill={isSaved ? 'currentColor' : 'none'}
                        />
                      )}
                      <span>{isSaved ? t('Saqlangan') : t('Saqlash')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setReportTarget({
                          id: question.id,
                          label: `${idx + 1}-savol · ${question.topic_title}`,
                        })
                      }
                      className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors"
                      style={{
                        backgroundColor: 'var(--fon)',
                        borderColor: 'var(--chegara)',
                        color: 'var(--matn-ikkinchi)',
                      }}
                    >
                      <Flag className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">{t('Xato haqida xabar berish')}</span>
                      <span className="sm:hidden">{t('Xabar')}</span>
                    </button>
                  </div>
                </div>

                <h2 className="text-lg leading-snug font-bold">{t(question.question_text)}</h2>

                {(question.image_url || question.illustration_key) && (
                  <QuestionImage
                    imageUrl={question.image_url}
                    illustrationKey={question.illustration_key}
                    alt={t(question.topic_title)}
                    theme={theme}
                    fallbackLabel={t("Rasmni yuklab bo'lmadi")}
                  />
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div
                    className="rounded-xl border p-3.5"
                    style={
                      isCorrect
                        ? {
                            backgroundColor: 'var(--muvaffaqiyat-fon)',
                            borderColor: 'var(--muvaffaqiyat-chegara)',
                          }
                        : {
                            backgroundColor: 'var(--xato-fon)',
                            borderColor: 'var(--xato-chegara)',
                          }
                    }
                  >
                    <div
                      className="text-xs font-semibold"
                      style={{ color: isCorrect ? 'var(--muvaffaqiyat)' : 'var(--xato)' }}
                    >
                      {t('Sizning javobingiz')}
                    </div>
                    <div className="mt-1 text-sm font-semibold">
                      {selectedOption
                        ? `${selectedOption.option_label}. ${t(selectedOption.option_text)}`
                        : t('Javob tanlanmagan')}
                    </div>
                  </div>

                  <div
                    className="rounded-xl border p-3.5"
                    style={{
                      backgroundColor: 'var(--muvaffaqiyat-fon)',
                      borderColor: 'var(--muvaffaqiyat-chegara)',
                    }}
                  >
                    <div className="text-xs font-semibold" style={{ color: 'var(--muvaffaqiyat)' }}>
                      {t("To'g'ri javob")}
                    </div>
                    <div className="mt-1 text-sm font-semibold">
                      {correctOption
                        ? `${correctOption.option_label}. ${t(correctOption.option_text)}`
                        : '—'}
                    </div>
                  </div>
                </div>

                {/* YHQ qoida izohi bloki */}
                {question.explanation_text && (
                  <div
                    className="rounded-xl border border-l-4 p-4"
                    style={{
                      backgroundColor: 'var(--urgu-fon)',
                      borderColor: 'var(--urgu-chegara)',
                      borderLeftColor: 'var(--urgu)',
                    }}
                  >
                    <div
                      className="flex items-center gap-2 text-sm font-bold"
                      style={{ color: 'var(--urgu)' }}
                    >
                      <Lightbulb className="h-4 w-4 shrink-0" />
                      <span>{t("Nega aynan bu javob to'g'ri?")}</span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed sm:text-[15px]">
                      {t(question.explanation_text)}
                    </p>
                    {question.rule_reference && (
                      <p
                        className="mt-2 text-xs font-medium"
                        style={{ color: 'var(--matn-ikkinchi)' }}
                      >
                        {t(`Manba: ${question.rule_reference}`)}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}

      {/* Xato haqida xabar berish oynasi */}
      {reportTarget && (
        <QuestionReportModal
          questionId={reportTarget.id}
          questionLabel={reportTarget.label}
          onClose={() => setReportTarget(null)}
        />
      )}
    </main>
  );
}
