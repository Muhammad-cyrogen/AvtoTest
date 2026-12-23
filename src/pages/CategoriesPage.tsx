import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Image,
  Layers,
  Play,
  RefreshCw,
  Shuffle,
  Signpost,
} from 'lucide-react';
import { useScript } from '../context/ScriptContext';
import type {
  Category,
  DashboardStats,
  QuizConfig,
  QuizMode,
  TestFilterType,
} from '../types/quiz';

interface CategoriesPageProps {
  initialFilter: TestFilterType;
  categories: Category[];
  stats: DashboardStats | null;
  loading: boolean;
  error: string | null;
  onRetryLoad: () => void;
  onBack: () => void;
  onStartQuiz: (config: QuizConfig) => void;
}

const FILTER_TABS: Array<{
  type: TestFilterType;
  label: string;
  icon: typeof Layers;
}> = [
  { type: 'category', label: 'Mavzular', icon: Layers },
  { type: 'road_signs', label: "Yo'l belgilari", icon: Signpost },
  { type: 'with_images', label: 'Rasmli', icon: Image },
  { type: 'mixed', label: 'Aralash', icon: Shuffle },
  { type: 'mistakes', label: 'Xatolar', icon: AlertTriangle },
  { type: 'saved', label: 'Saqlanganlar', icon: Bookmark },
];

export function CategoriesPage({
  initialFilter,
  categories,
  stats,
  loading,
  error,
  onRetryLoad,
  onBack,
  onStartQuiz,
}: CategoriesPageProps) {
  const { t } = useScript();
  const [activeFilter, setActiveFilter] = useState<TestFilterType>(initialFilter);
  const [mode, setMode] = useState<QuizMode>('learning');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  useEffect(() => {
    setActiveFilter(initialFilter);
    setSelectedCategoryId(null);
  }, [initialFilter]);

  const visibleCategories = useMemo(() => {
    if (activeFilter === 'category') {
      return categories.filter((c) => c.kind === 'topic');
    }
    if (activeFilter === 'road_signs') {
      return categories.filter((c) => c.kind === 'road_sign');
    }
    return [];
  }, [activeFilter, categories]);

  const selectedCategory = useMemo(
    () => visibleCategories.find((c) => c.id === selectedCategoryId) ?? null,
    [visibleCategories, selectedCategoryId]
  );

  const availableCount = useMemo(() => {
    if (!stats) return 0;
    switch (activeFilter) {
      case 'category':
        if (selectedCategory) return selectedCategory.questionCount;
        return visibleCategories.reduce((sum, c) => sum + c.questionCount, 0);
      case 'road_signs':
        if (selectedCategory) return selectedCategory.questionCount;
        return stats.roadSignCount;
      case 'with_images':
        return stats.withImagesCount;
      case 'mixed':
        return stats.totalQuestions;
      case 'mistakes':
        return stats.mistakesCount;
      case 'saved':
        return stats.savedCount;
      default:
        return 0;
    }
  }, [activeFilter, selectedCategory, stats, visibleCategories]);

  const currentHeading = useMemo(() => {
    switch (activeFilter) {
      case 'category':
        return "Mavzular bo'yicha testlar";
      case 'road_signs':
        return "Yo'l belgilari bo'yicha testlar";
      case 'with_images':
        return 'Rasmli savollar';
      case 'mixed':
        return 'Aralash / tasodifiy test';
      case 'mistakes':
        return 'Xato qilingan savollar';
      case 'saved':
        return 'Saqlangan savollar';
    }
  }, [activeFilter]);

  const handleStart = () => {
    if (availableCount === 0) return;

    let title = currentHeading;
    if (activeFilter === 'category') {
      title = selectedCategory ? selectedCategory.title : "Barcha mavzular bo'yicha";
    } else if (activeFilter === 'road_signs') {
      title = selectedCategory ? selectedCategory.title : "Barcha yo'l belgilari";
    }

    onStartQuiz({
      filterType: activeFilter === 'category' && !selectedCategory ? 'mixed' : activeFilter,
      mode,
      title,
      categoryId: selectedCategory?.id ?? null,
    });
  };

  const handleStartCategoryDirect = (cat: Category) => {
    if (cat.questionCount === 0) return;
    onStartQuiz({
      filterType: activeFilter === 'road_signs' ? 'road_signs' : 'category',
      mode,
      title: cat.title,
      categoryId: cat.id,
    });
  };

  return (
    <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Orqaga va sarlavha */}
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={onBack}
          className="btn-secondary inline-flex h-10 w-fit cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('Bosh sahifaga')}
        </button>

        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h1 className="text-2xl font-extrabold sm:text-[28px]">{t(currentHeading)}</h1>
            <p className="mt-1 text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
              {t("Kerakli bo'lim hamda ishlash rejimini tanlab testni boshlang.")}
            </p>
          </div>
        </div>
      </div>

      {/* 6 ta filtr tablari */}
      <nav
        aria-label={t('Test filtrlari')}
        className="flex flex-wrap items-center gap-2"
      >
        {FILTER_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeFilter === tab.type;
          return (
            <button
              key={tab.type}
              type="button"
              onClick={() => {
                setActiveFilter(tab.type);
                setSelectedCategoryId(null);
              }}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold transition-colors"
              style={
                active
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
              <Icon className="h-4 w-4 shrink-0" />
              <span>{t(tab.label)}</span>
            </button>
          );
        })}
      </nav>

      {/* Ishlash rejimini tanlash (O'rganish / Imtihon) */}
      <section className="surface-card flex flex-col gap-3 rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold">{t('Ishlash rejimi')}</h2>
          <span className="text-xs font-medium" style={{ color: 'var(--matn-ikkinchi)' }}>
            {t('Istalgan test turi bilan ishlaydi')}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setMode('learning')}
            className="flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] p-4 text-left transition-all"
            style={
              mode === 'learning'
                ? {
                    backgroundColor: 'var(--asosiy-yumshoq)',
                    borderColor: 'var(--asosiy)',
                  }
                : {
                    backgroundColor: 'var(--fon)',
                    borderColor: 'var(--chegara)',
                  }
            }
          >
            <span
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
              style={{
                backgroundColor: mode === 'learning' ? 'var(--asosiy)' : 'var(--sirt)',
                color: mode === 'learning' ? '#FFFFFF' : 'var(--matn-ikkinchi)',
                border: mode === 'learning' ? 'none' : '1px solid var(--chegara)',
              }}
            >
              <BookOpen className="h-4 w-4" />
            </span>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold sm:text-base">{t("O'rganish rejimi")}</span>
                {mode === 'learning' && (
                  <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--asosiy-matn)' }} />
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
                {t("Har bir javobdan keyin darhol to'g'ri javob va YHQ qoida izohi chiqadi.")}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMode('exam')}
            className="flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] p-4 text-left transition-all"
            style={
              mode === 'exam'
                ? {
                    backgroundColor: 'var(--asosiy-yumshoq)',
                    borderColor: 'var(--asosiy)',
                  }
                : {
                    backgroundColor: 'var(--fon)',
                    borderColor: 'var(--chegara)',
                  }
            }
          >
            <span
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
              style={{
                backgroundColor: mode === 'exam' ? 'var(--asosiy)' : 'var(--sirt)',
                color: mode === 'exam' ? '#FFFFFF' : 'var(--matn-ikkinchi)',
                border: mode === 'exam' ? 'none' : '1px solid var(--chegara)',
              }}
            >
              <ClipboardCheck className="h-4 w-4" />
            </span>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold sm:text-base">{t('Imtihon rejimi')}</span>
                {mode === 'exam' && (
                  <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--asosiy-matn)' }} />
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
                {t("Javoblar test yakunigacha yashirin bo'ladi, so'ng ball va batafsil tahlil chiqadi.")}
              </p>
            </div>
          </button>
        </div>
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
            <p className="text-sm">{t(error)}</p>
          </div>
          <button
            type="button"
            onClick={onRetryLoad}
            className="btn-primary inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-semibold"
          >
            <RefreshCw className="h-4 w-4" />
            {t('Qayta urinish')}
          </button>
        </div>
      )}

      {/* Yuklanmoqda skeleti */}
      {loading && !stats && (
        <div className="flex flex-col gap-3">
          {[1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="surface-card h-[76px] animate-pulse rounded-2xl"
              style={{ backgroundColor: 'var(--skelet)' }}
            />
          ))}
        </div>
      )}

      {/* Mavzular yoki Yo'l belgilari ro'yxati */}
      {!loading && (activeFilter === 'category' || activeFilter === 'road_signs') && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold">
              {activeFilter === 'category'
                ? t("Mavzuni tanlang")
                : t("Yo'l belgilari toifasini tanlang")}
            </h2>
            {selectedCategory && (
              <button
                type="button"
                onClick={() => setSelectedCategoryId(null)}
                className="cursor-pointer text-xs font-semibold underline"
                style={{ color: 'var(--asosiy-matn)' }}
              >
                {t("Barchasini tanlash")}
              </button>
            )}
          </div>

          <div className="flex flex-col gap-2.5">
            {visibleCategories.map((cat) => {
              const isSelected = selectedCategoryId === cat.id;
              return (
                <div
                  key={cat.id}
                  onClick={() =>
                    setSelectedCategoryId((prev) => (prev === cat.id ? null : cat.id))
                  }
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedCategoryId((prev) => (prev === cat.id ? null : cat.id));
                    }
                  }}
                  className="surface-card flex cursor-pointer flex-col justify-between gap-3 rounded-2xl p-4 transition-all sm:flex-row sm:items-center sm:p-5"
                  style={
                    isSelected
                      ? {
                          borderColor: 'var(--asosiy)',
                          backgroundColor: 'var(--asosiy-yumshoq)',
                        }
                      : undefined
                  }
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold sm:text-lg">{t(cat.title)}</h3>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums"
                        style={{
                          backgroundColor: 'var(--fon)',
                          color: 'var(--matn-ikkinchi)',
                          border: '1px solid var(--chegara)',
                        }}
                      >
                        {t(`${cat.questionCount} ta savol`)}
                      </span>
                    </div>
                    <p className="text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
                      {t(cat.description)}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={cat.questionCount === 0}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStartCategoryDirect(cat);
                    }}
                    className="btn-secondary inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold"
                  >
                    <span>{t('Boshlash')}</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Filtr xulosasi yoki bo'sh holat */}
      {!loading && stats && (
        <>
          {availableCount === 0 ? (
            <section className="surface-card flex flex-col items-center gap-3 rounded-2xl p-8 text-center">
              <span
                className="flex h-12 w-12 items-center justify-center rounded-2xl"
                style={{
                  backgroundColor: 'var(--fon)',
                  color: 'var(--matn-ikkinchi)',
                  border: '1px solid var(--chegara)',
                }}
              >
                {activeFilter === 'mistakes' ? (
                  <CheckCircle2 className="h-6 w-6" style={{ color: 'var(--muvaffaqiyat)' }} />
                ) : (
                  <Bookmark className="h-6 w-6" />
                )}
              </span>

              <h2 className="text-lg font-bold">
                {activeFilter === 'mistakes'
                  ? t("Hali xato qilingan savollar yo'q — ajoyib natija!")
                  : activeFilter === 'saved'
                    ? t("Hali saqlangan savollar yo'q")
                    : t("Ushbu bo'limda hali savollar topilmadi")}
              </h2>

              <p className="max-w-[46ch] text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
                {activeFilter === 'mistakes'
                  ? t("Test yechganingizda noto'g'ri javob berilgan savollar avtomatik shu yerda to'planadi.")
                  : activeFilter === 'saved'
                    ? t("Test yechish paytida qiyin savollar tagidagi \"Saqlash\" tugmasini bosing — ular shu bo'limda qayta chiqadi.")
                    : t("Boshqa bo'limni tanlang yoki aralash testdan boshlang.")}
              </p>

              <button
                type="button"
                onClick={() =>
                  onStartQuiz({
                    filterType: 'mixed',
                    mode: 'learning',
                    title: 'Aralash / tasodifiy test',
                  })
                }
                className="btn-primary mt-1 inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl px-6 text-sm font-semibold"
              >
                <Play className="h-4 w-4 fill-current" />
                {t('Testni boshlash')}
              </button>
            </section>
          ) : (
            <section className="surface-card flex flex-col items-start justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:p-6">
              <div className="flex flex-col gap-1">
                <span
                  className="text-xs font-bold tracking-wide uppercase"
                  style={{ color: 'var(--asosiy-matn)' }}
                >
                  {mode === 'learning' ? t("O'rganish rejimi") : t('Imtihon rejimi')}
                </span>
                <h2 className="text-lg font-bold sm:text-xl">
                  {selectedCategory
                    ? t(selectedCategory.title)
                    : activeFilter === 'category'
                      ? t("Barcha mavzular bo'yicha test")
                      : t(currentHeading)}
                </h2>
                <p className="text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t(`Tanlangan to'plamda ${availableCount} ta savol tayyor.`)}
                </p>
              </div>

              <button
                type="button"
                onClick={handleStart}
                className="btn-primary inline-flex min-h-[48px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-6 text-base font-semibold sm:w-auto"
              >
                <Play className="h-[18px] w-[18px] fill-current" />
                {t('Testni boshlash')}
              </button>
            </section>
          )}
        </>
      )}
    </main>
  );
}
