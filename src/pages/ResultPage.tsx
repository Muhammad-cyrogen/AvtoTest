import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Home,
  Lightbulb,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { QuizResultData } from '../types/quiz';

interface ResultPageProps {
  result: QuizResultData;
  onRetry: () => void;
  onGoHome: () => void;
}

export function ResultPage({ result, onRetry, onGoHome }: ResultPageProps) {
  const [filter, setFilter] = useState<'all' | 'wrong'>('all');
  const passed = result.percentage >= 75;

  const filteredQuestions = result.questions.filter((q) => {
    if (filter === 'all') return true;
    const selectedId = result.selectedOptionIds[q.id];
    const selectedOption = q.question_options.find((o) => o.id === selectedId);
    return !selectedOption?.is_correct;
  });

  return (
    <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Yakuniy natija kartasi */}
      <section className="surface-card flex flex-col gap-5 rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="flex flex-col gap-2.5">
            <span
              className="inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold"
              style={
                passed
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
              {passed ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              {passed ? "Sinov testidan muvaffaqiyatli o'tdingiz!" : 'Yana bir bor mashq qiling'}
            </span>

            <h1 className="text-[28px] leading-tight font-extrabold tabular-nums sm:text-[32px]">
              {result.correctCount} / {result.totalQuestions} ({result.percentage}%)
            </h1>

            <p className="text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
              Har bir savolning batafsil YHQ qoida izohi quyida keltirilgan.
            </p>
          </div>

          {/* To'g'ri / Noto'g'ri ko'rsatkichlari */}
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
                To&apos;g&apos;ri javob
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
                Noto&apos;g&apos;ri javob
              </div>
            </div>
          </div>
        </div>

        {/* Supabase saqlash holati */}
        {result.savedToSupabase ? (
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
              Urinish Supabase bazasiga saqlandi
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
                Bazaga saqlanmadi:{' '}
              </span>
              <span>{result.saveError ?? "Noma'lum xato."}</span>
            </div>
          </div>
        )}

        {/* Asosiy tugmalar */}
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onRetry}
            className="btn-primary inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl px-6 text-base font-semibold"
          >
            <RotateCcw className="h-4 w-4" />
            Qayta urinish
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="btn-secondary inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-base font-semibold"
          >
            <Home className="h-4 w-4" />
            Bosh sahifaga
          </button>
        </div>
      </section>

      {/* Filtr tablari */}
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
            Barchasi ({result.totalQuestions})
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
            Faqat xatolar ({result.wrongCount})
          </button>
        </div>

        <span className="text-xs font-medium" style={{ color: 'var(--matn-ikkinchi)' }}>
          Har bir savol uchun YHQ izohi keltirilgan
        </span>
      </div>

      {/* Savollar tahlili */}
      {filteredQuestions.length === 0 ? (
        <div className="surface-card flex flex-col items-center gap-2 rounded-2xl p-8 text-center">
          <CheckCircle2 className="h-8 w-8" style={{ color: 'var(--muvaffaqiyat)' }} />
          <h2 className="text-lg font-bold">Xato qilingan savollar yo&apos;q — ajoyib natija!</h2>
          <p className="text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
            Barcha savollarning YHQ izohini ko&apos;rish uchun &ldquo;Barchasi&rdquo; bo&apos;limiga o&apos;ting.
          </p>
        </div>
      ) : (
        <section className="flex flex-col gap-4">
          {filteredQuestions.map((question) => {
            const selectedId = result.selectedOptionIds[question.id];
            const selectedOption = question.question_options.find((o) => o.id === selectedId);
            const correctOption = question.question_options.find((o) => o.is_correct);
            const isCorrect = Boolean(selectedOption?.is_correct);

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
                    {question.order_index}-savol ·{' '}
                    {isCorrect ? "To'g'ri javob" : "Noto'g'ri javob"}
                  </span>
                  <span className="text-xs font-medium" style={{ color: 'var(--matn-ikkinchi)' }}>
                    {question.topic_title}
                  </span>
                </div>

                <h2 className="text-lg leading-snug font-bold">{question.question_text}</h2>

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
                      Sizning javobingiz
                    </div>
                    <div className="mt-1 text-sm font-semibold">
                      {selectedOption
                        ? `${selectedOption.option_label}. ${selectedOption.option_text}`
                        : 'Javob tanlanmagan'}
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
                      To&apos;g&apos;ri javob
                    </div>
                    <div className="mt-1 text-sm font-semibold">
                      {correctOption
                        ? `${correctOption.option_label}. ${correctOption.option_text}`
                        : '—'}
                    </div>
                  </div>
                </div>

                {/* YHQ qoida izohi bloki */}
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
                    <span>Nega aynan bu javob to&apos;g&apos;ri?</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed sm:text-[15px]">
                    {question.explanation_text}
                  </p>
                  <p
                    className="mt-2 text-xs font-medium"
                    style={{ color: 'var(--matn-ikkinchi)' }}
                  >
                    Manba: {question.rule_reference}
                  </p>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
