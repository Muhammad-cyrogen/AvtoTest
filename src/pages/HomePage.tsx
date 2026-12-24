import {
  AlertCircle,
  AlertTriangle,
  Bookmark,
  BookOpen,
  ChevronRight,
  Clock,
  Image,
  Layers,
  Loader2,
  LogIn,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
  Signpost,
  SlidersHorizontal,
  XCircle,
} from 'lucide-react';
import { useScript } from '../context/ScriptContext';
import { isSupabaseConfigured } from '../lib/supabase';
import type { GuestUsage } from '../types/auth';
import type { ActiveSessionData, DashboardStats, TestFilterType } from '../types/quiz';

interface HomePageProps {
  stats: DashboardStats | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  guestUsage: GuestUsage | null;
  activeSession: ActiveSessionData | null;
  abandoningSession?: boolean;
  onRetryLoad: () => void;
  onStartQuickExam: () => void;
  onOpenCustomExam: () => void;
  onOpenFilter: (filterType: TestFilterType) => void;
  onOpenAuth: (mode?: 'signin' | 'signup') => void;
  onResumeActiveSession: () => void;
  onAbandonActiveSession: () => void;
}

function formatRemaining(seconds: number | null): string {
  if (seconds === null) return '';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function HomePage({
  stats,
  loading,
  error,
  isAuthenticated,
  guestUsage,
  activeSession,
  abandoningSession = false,
  onRetryLoad,
  onStartQuickExam,
  onOpenCustomExam,
  onOpenFilter,
  onOpenAuth,
  onResumeActiveSession,
  onAbandonActiveSession,
}: HomePageProps) {
  const { t } = useScript();

  const examSettings = stats?.examSettings ?? {
    question_count: 20,
    time_limit_minutes: 25,
    pass_threshold: 18,
    guest_question_limit: 20,
    guest_exam_limit: 1,
  };

  const testTypeCards: Array<{
    type: TestFilterType;
    title: string;
    subtitle: string;
    badge: string;
    icon: typeof BookOpen;
    tone: 'primary' | 'accent' | 'success' | 'danger';
  }> = [
    {
      type: 'category',
      title: "Mavzular bo'yicha",
      subtitle: "Chorraha, tezlik, to'xtash va svetofor qoidalarini alohida o'rganing.",
      badge: stats ? `${stats.topicCount} ta mavzu` : '...',
      icon: Layers,
      tone: 'primary',
    },
    {
      type: 'mixed',
      title: 'Aralash / tasodifiy',
      subtitle: "Barcha bo'limlardan aralashtirilgan savollar bilan bilimingizni sinang.",
      badge: stats ? `${stats.totalQuestions} ta savol` : '...',
      icon: Shuffle,
      tone: 'primary',
    },
    {
      type: 'road_signs',
      title: "Yo'l belgilari",
      subtitle: 'Imtiyoz, taqiqlovchi, ogohlantiruvchi va buyuruvchi belgilar testi.',
      badge: stats ? `${stats.roadSignCount} ta savol` : '...',
      icon: Signpost,
      tone: 'accent',
    },
    {
      type: 'with_images',
      title: 'Rasmli savollar',
      subtitle: "Chorraha vaziyatlari va yo'l belgilari rasmlari asosidagi savollar.",
      badge: stats ? `${stats.withImagesCount} ta savol` : '...',
      icon: Image,
      tone: 'success',
    },
    {
      type: 'mistakes',
      title: 'Xato qilinganlar',
      subtitle: "Avval noto'g'ri javob bergan savollaringizni qayta ishlab mustahkamlang.",
      badge: stats ? `${stats.mistakesCount} ta xato` : '...',
      icon: AlertTriangle,
      tone: 'danger',
    },
    {
      type: 'saved',
      title: 'Saqlangan savollar',
      subtitle: "Qiyin yoki muhim deb belgilab qo'ygan savollaringiz to'plami.",
      badge: stats ? `${stats.savedCount} ta saqlangan` : '...',
      icon: Bookmark,
      tone: 'accent',
    },
  ];

  const toneStyles = {
    primary: { bg: 'var(--asosiy-yumshoq)', color: 'var(--asosiy-matn)' },
    accent: { bg: 'var(--urgu-fon)', color: 'var(--urgu)' },
    success: { bg: 'var(--muvaffaqiyat-fon)', color: 'var(--muvaffaqiyat)' },
    danger: { bg: 'var(--xato-fon)', color: 'var(--xato)' },
  };

  const activeAnsweredCount = activeSession ? Object.keys(activeSession.answers).length : 0;

  return (
    <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-9">
      {/* Uzilishdan davom ettirish banneri (faol 'boshlandi' sessiya mavjud bo'lsa) */}
      {activeSession && (
        <section
          className="flex flex-col justify-between gap-4 rounded-2xl border border-l-4 p-4 sm:flex-row sm:items-center sm:p-5"
          style={{
            backgroundColor: 'var(--asosiy-yumshoq)',
            borderColor: 'var(--asosiy)',
            borderLeftColor: 'var(--asosiy)',
          }}
        >
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-full px-2.5 py-0.5 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--asosiy)',
                  color: '#FFFFFF',
                }}
              >
                {activeSession.attempt.mode === 'exam'
                  ? t('Faol imtihon')
                  : t("Tugallanmagan mashq")}
              </span>
              {activeSession.attempt.remaining_seconds !== null && (
                <span
                  className="inline-flex items-center gap-1 text-xs font-bold tabular-nums"
                  style={{ color: 'var(--asosiy-matn)' }}
                >
                  <Clock className="h-3.5 w-3.5" />
                  {t(`Qolgan vaqt: ${formatRemaining(activeSession.attempt.remaining_seconds)}`)}
                </span>
              )}
            </div>
            <h2 className="text-base font-extrabold sm:text-lg">
              {t(activeSession.attempt.title)}
            </h2>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
              {t(
                `${activeAnsweredCount} / ${activeSession.attempt.total_questions} savol belgilangan. To'xtagan joyingizdan davom ettiring.`
              )}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:shrink-0">
            <button
              type="button"
              onClick={onResumeActiveSession}
              disabled={abandoningSession}
              className="btn-primary inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold"
            >
              <Play className="h-4 w-4 fill-current" />
              {t('Davom ettirish')}
            </button>
            <button
              type="button"
              onClick={onAbandonActiveSession}
              disabled={abandoningSession}
              className="btn-secondary inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold"
            >
              {abandoningSession ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              {t("To'xtatish")}
            </button>
          </div>
        </section>
      )}

      {/* Asosiy kirish kartasi */}
      <section className="surface-card rounded-2xl p-5 sm:p-8">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1fr_290px] lg:gap-8">
          <div className="flex flex-col gap-4">
            <span
              className="inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--asosiy-yumshoq)',
                color: 'var(--asosiy-matn)',
              }}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {t("O'zbekiston YHQ o'quv simulyatori")}
            </span>

            <h1 className="text-[26px] leading-[1.2] font-extrabold tracking-tight sm:text-[32px]">
              {t("YHQ qoidalarini tushunib o'rganing va imtihondan birinchi urinishda o'ting")}
            </h1>

            <p
              className="max-w-[60ch] text-[15px] leading-relaxed sm:text-base"
              style={{ color: 'var(--matn-ikkinchi)' }}
            >
              {t(
                "Javoblarni shunchaki yodlab olmang. O'rganish rejimida har bir javobdan keyin darhol YHQ qoida izohini oling, imtihon rejimida esa bilimingizni sinab ko'ring."
              )}
            </p>

            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                type="button"
                onClick={onStartQuickExam}
                className="btn-primary inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-6 text-base font-semibold sm:w-auto"
              >
                <Play className="h-[18px] w-[18px] fill-current" />
                {t('Rasmiy imtihonni boshlash')}
              </button>

              <button
                type="button"
                onClick={onOpenCustomExam}
                className="btn-secondary inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold sm:w-auto"
              >
                <SlidersHorizontal className="h-4 w-4" />
                {t('Erkin imtihon')}
              </button>

              <button
                type="button"
                onClick={() => onOpenFilter('category')}
                className="btn-secondary inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold sm:w-auto"
              >
                <BookOpen className="h-4 w-4" />
                {t("Mavzu tanlab o'rganish")}
              </button>
            </div>
          </div>

          {/* Imtihon standarti mini-bloki (DESIGN.md) */}
          <div
            className="flex flex-col gap-3 rounded-2xl border p-4 sm:p-5"
            style={{
              backgroundColor: 'var(--fon)',
              borderColor: 'var(--chegara)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className="text-xs font-semibold tracking-wide uppercase"
                style={{ color: 'var(--matn-ikkinchi)' }}
              >
                {t('Imtihon standarti')}
              </span>
              <span
                className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--muvaffaqiyat-fon)',
                  color: 'var(--muvaffaqiyat)',
                }}
              >
                {t('Bepul')}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div
                className="rounded-xl border p-2.5 text-center"
                style={{
                  backgroundColor: 'var(--sirt)',
                  borderColor: 'var(--chegara)',
                }}
              >
                <div className="font-[Nunito] text-xl font-extrabold tabular-nums">
                  {examSettings.question_count}
                </div>
                <div className="text-[11px] font-medium" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t('savol')}
                </div>
              </div>
              <div
                className="rounded-xl border p-2.5 text-center"
                style={{
                  backgroundColor: 'var(--sirt)',
                  borderColor: 'var(--chegara)',
                }}
              >
                <div className="font-[Nunito] text-xl font-extrabold tabular-nums">
                  {examSettings.time_limit_minutes}
                </div>
                <div className="text-[11px] font-medium" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t('daqiqa')}
                </div>
              </div>
              <div
                className="rounded-xl border p-2.5 text-center"
                style={{
                  backgroundColor: 'var(--sirt)',
                  borderColor: 'var(--chegara)',
                }}
              >
                <div className="font-[Nunito] text-xl font-extrabold tabular-nums">
                  {examSettings.pass_threshold}/{examSettings.question_count}
                </div>
                <div className="text-[11px] font-medium" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t("o'tish")}
                </div>
              </div>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: 'var(--matn-ikkinchi)' }}>
              {stats
                ? t(
                    `Hozir bazada ${stats.totalQuestions} ta YHQ savoli (shundan ${stats.withImagesCount} tasi rasmli) tayyor.`
                  )
                : t("Bazadagi savollar soni yuklanmoqda...")}
            </p>
          </div>
        </div>

        {/* Mehmon uchun sinov limiti eslatmasi (dizayn-tz.md 1-ekran) */}
        {!isAuthenticated && guestUsage && (
          <div
            className="mt-5 flex flex-col justify-between gap-3 rounded-xl border border-l-4 p-4 sm:flex-row sm:items-center"
            style={{
              backgroundColor: 'var(--urgu-fon)',
              borderColor: 'var(--urgu-chegara)',
              borderLeftColor: 'var(--urgu)',
            }}
          >
            <div className="flex items-start gap-2.5 text-sm">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--urgu)' }} />
              <div>
                <p className="font-bold" style={{ color: 'var(--urgu)' }}>
                  {guestUsage.limitReached
                    ? t('Mehmon sinov limiti tugadi')
                    : t("Mehmon rejimi: ro'yxatdan o'tmasdan sinab ko'ring")}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed sm:text-sm">
                  {guestUsage.limitReached
                    ? t(
                        "Cheksiz testlar yechish va natijalaringizni saqlab qolish uchun bepul ro'yxatdan o'ting."
                      )
                    : t(
                        `Qolgan bepul limit: ${Math.max(0, guestUsage.examLimit - guestUsage.completedExams)} ta sinov imtihoni yoki ${Math.max(0, guestUsage.questionLimit - guestUsage.answeredQuestions)} / ${guestUsage.questionLimit} ta savol.`
                      )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenAuth(guestUsage.limitReached ? 'signup' : 'signin')}
              className="btn-secondary inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold"
            >
              <LogIn className="h-4 w-4" style={{ color: 'var(--asosiy-matn)' }} />
              {guestUsage.limitReached ? t("Ro'yxatdan o'tish") : t('Kirish')}
            </button>
          </div>
        )}

        {/* Supabase .env eslatmasi */}
        {!isSupabaseConfigured && (
          <div
            className="mt-6 flex items-start gap-3 rounded-xl border p-4"
            style={{
              backgroundColor: 'var(--urgu-fon)',
              borderColor: 'var(--urgu-chegara)',
            }}
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--urgu)' }} />
            <div className="text-sm leading-relaxed">
              <p className="font-semibold" style={{ color: 'var(--urgu)' }}>
                {t('Supabase ulanishi hali sozlanmagan')}
              </p>
              <p className="mt-1" style={{ color: 'var(--matn)' }}>
                {t(
                  "Loyiha ildizida .env faylini yaratib VITE_SUPABASE_URL va VITE_SUPABASE_ANON_KEY qiymatlarini kiriting."
                )}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Xato holati */}
      {error && (
        <div
          className="flex flex-col gap-3 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between"
          style={{
            backgroundColor: 'var(--xato-fon)',
            borderColor: 'var(--xato-chegara)',
          }}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--xato)' }} />
            <div className="text-sm leading-relaxed">
              <p className="font-bold" style={{ color: 'var(--xato)' }}>
                {t("Ma'lumotlarni yuklab bo'lmadi")}
              </p>
              <p className="mt-0.5">{t(error)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetryLoad}
            className="btn-primary inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold"
          >
            <RefreshCw className="h-4 w-4" />
            {t('Qayta urinish')}
          </button>
        </div>
      )}

      {/* 6 ta test turi kartalari (dizayn-tz.md 1-ekran) */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold sm:text-2xl">{t("Test turlari bo'yicha mashq")}</h2>
            <p className="text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
              {t("O'zingizga kerakli bo'limni tanlang va o'rganish yoki imtihon rejimida boshlang.")}
            </p>
          </div>
        </div>

        {loading && !stats ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((item) => (
              <div
                key={item}
                className="surface-card flex h-[156px] flex-col justify-between rounded-2xl p-5"
              >
                <div className="flex items-center justify-between">
                  <div
                    className="h-10 w-10 animate-pulse rounded-xl"
                    style={{ backgroundColor: 'var(--skelet)' }}
                  />
                  <div
                    className="h-6 w-20 animate-pulse rounded-full"
                    style={{ backgroundColor: 'var(--skelet)' }}
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <div
                    className="h-5 w-2/3 animate-pulse rounded-md"
                    style={{ backgroundColor: 'var(--skelet)' }}
                  />
                  <div
                    className="h-4 w-full animate-pulse rounded-md"
                    style={{ backgroundColor: 'var(--skelet)' }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {testTypeCards.map((card) => {
              const Icon = card.icon;
              const tone = toneStyles[card.tone];
              return (
                <button
                  key={card.type}
                  type="button"
                  onClick={() => onOpenFilter(card.type)}
                  className="surface-card group flex cursor-pointer flex-col justify-between gap-4 rounded-2xl p-5 text-left transition-all hover:border-[var(--asosiy)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: tone.bg,
                        color: tone.color,
                      }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>

                    <span
                      className="rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums"
                      style={{
                        backgroundColor: 'var(--fon)',
                        color: 'var(--matn-ikkinchi)',
                        border: '1px solid var(--chegara)',
                      }}
                    >
                      {t(card.badge)}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-bold">{t(card.title)}</h3>
                      <ChevronRight
                        className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                        style={{ color: 'var(--matn-ikkinchi)' }}
                      />
                    </div>
                    <p
                      className="text-sm leading-relaxed"
                      style={{ color: 'var(--matn-ikkinchi)' }}
                    >
                      {t(card.subtitle)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
