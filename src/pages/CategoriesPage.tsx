import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Image,
  Layers,
  Play,
  RefreshCw,
  Shuffle,
  Signpost,
  SlidersHorizontal,
} from 'lucide-react';
import { useScript } from '../context/ScriptContext';
import type {
  Category,
  DashboardStats,
  DifficultyLevel,
  QuizConfig,
  TestFilterType,
} from '../types/quiz';

export type ModeSelection = 'learning' | 'official_exam' | 'custom_exam';

interface CategoriesPageProps {
  initialFilter: TestFilterType;
  initialMode?: ModeSelection;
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

const DIFFICULTY_OPTIONS: Array<{ value: DifficultyLevel; label: string }> = [
  { value: 'all', label: 'Barchasi' },
  { value: 'easy', label: 'Oson' },
  { value: 'medium', label: "O'rta" },
  { value: 'hard', label: 'Qiyin' },
];

const CUSTOM_COUNT_PRESETS = [5, 10, 15, 20];
const CUSTOM_TIME_PRESETS: Array<{ value: number; label: string }> = [
  { value: 0, label: 'Vaqtsiz' },
  { value: 5, label: '5 daq' },
  { value: 10, label: '10 daq' },
  { value: 15, label: '15 daq' },
  { value: 25, label: '25 daq' },
];

export function CategoriesPage({
  initialFilter,
  initialMode = 'learning',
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
  const [modeChoice, setModeChoice] = useState<ModeSelection>(initialMode);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  // Erkin imtihon sozlamalari
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('all');
  const [customCount, setCustomCount] = useState<number>(10);
  const [customTimeMinutes, setCustomTimeMinutes] = useState<number>(15);

  useEffect(() => {
    setActiveFilter(initialFilter);
    setSelectedCategoryId(null);
  }, [initialFilter]);

  useEffect(() => {
    setModeChoice(initialMode);
  }, [initialMode]);

  const examSettings = stats?.examSettings ?? {
    question_count: 20,
    time_limit_minutes: 25,
    pass_threshold: 18,
    guest_question_limit: 20,
    guest_exam_limit: 1,
  };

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

  // Aniq filtr + kategoriya + qiyinlik darajasi bo'yicha mavjud savollar soni
  const availableCount = useMemo(() => {
    if (!stats) return 0;

    if (modeChoice === 'official_exam') {
      return Math.min(stats.totalQuestions, examSettings.question_count);
    }

    const activeDifficulty: DifficultyLevel = modeChoice === 'custom_exam' ? difficulty : 'all';
    const mistakeSet = new Set(stats.mistakeQuestionIds);
    const savedSet = new Set(stats.savedQuestionIds);

    return stats.questionMeta.filter((q) => {
      if (activeDifficulty !== 'all' && q.difficulty !== activeDifficulty) return false;

      switch (activeFilter) {
        case 'category':
          if (selectedCategory) return q.category_id === selectedCategory.id;
          return true;
        case 'road_signs':
          if (!q.is_road_sign) return false;
          if (selectedCategory) return q.category_id === selectedCategory.id;
          return true;
        case 'with_images':
          return q.has_image;
        case 'mixed':
          return true;
        case 'mistakes':
          return mistakeSet.has(q.id);
        case 'saved':
          return savedSet.has(q.id);
        default:
          return false;
      }
    }).length;
  }, [activeFilter, difficulty, examSettings.question_count, modeChoice, selectedCategory, stats]);

  const effectiveCustomCount = useMemo(() => {
    if (availableCount <= 0) return 0;
    return Math.min(Math.max(1, customCount), availableCount);
  }, [availableCount, customCount]);

  const currentHeading = useMemo(() => {
    if (modeChoice === 'official_exam') return 'Rasmiy imtihon simulyatori';
    if (modeChoice === 'custom_exam') return 'Erkin imtihon sozlamalari';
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
  }, [activeFilter, modeChoice]);

  const handleStart = () => {
    if (availableCount === 0) return;

    if (modeChoice === 'official_exam') {
      onStartQuiz({
        filterType: 'mixed',
        mode: 'exam',
        examSubtype: 'official',
        title: 'Rasmiy imtihon simulyatori',
        questionCount: examSettings.question_count,
        timeLimitMinutes: examSettings.time_limit_minutes,
      });
      return;
    }

    let title = currentHeading;
    if (modeChoice === 'custom_exam') {
      title = selectedCategory
        ? `Erkin imtihon: ${selectedCategory.title}`
        : activeFilter === 'road_signs'
          ? "Erkin imtihon: Yo'l belgilari"
          : activeFilter === 'with_images'
            ? 'Erkin imtihon: Rasmli savollar'
            : activeFilter === 'mistakes'
              ? 'Erkin imtihon: Xatolar'
              : activeFilter === 'saved'
                ? 'Erkin imtihon: Saqlanganlar'
                : 'Erkin imtihon';
    } else if (activeFilter === 'category') {
      title = selectedCategory ? selectedCategory.title : "Barcha mavzular bo'yicha";
    } else if (activeFilter === 'road_signs') {
      title = selectedCategory ? selectedCategory.title : "Barcha yo'l belgilari";
    }

    onStartQuiz({
      filterType: activeFilter === 'category' && !selectedCategory ? 'mixed' : activeFilter,
      mode: modeChoice === 'custom_exam' ? 'exam' : 'learning',
      examSubtype: modeChoice === 'custom_exam' ? 'custom' : null,
      title,
      categoryId: selectedCategory?.id ?? null,
      difficulty: modeChoice === 'custom_exam' ? difficulty : 'all',
      questionCount: modeChoice === 'custom_exam' ? effectiveCustomCount : null,
      timeLimitMinutes:
        modeChoice === 'custom_exam' && customTimeMinutes > 0 ? customTimeMinutes : null,
    });
  };

  const handleStartCategoryDirect = (cat: Category) => {
    if (cat.questionCount === 0) return;

    const isCustom = modeChoice === 'custom_exam';
    const isOfficial = modeChoice === 'official_exam';

    if (isOfficial) {
      onStartQuiz({
        filterType: 'mixed',
        mode: 'exam',
        examSubtype: 'official',
        title: 'Rasmiy imtihon simulyatori',
        questionCount: examSettings.question_count,
        timeLimitMinutes: examSettings.time_limit_minutes,
      });
      return;
    }

    onStartQuiz({
      filterType: activeFilter === 'road_signs' ? 'road_signs' : 'category',
      mode: isCustom ? 'exam' : 'learning',
      examSubtype: isCustom ? 'custom' : null,
      title: isCustom ? `Erkin imtihon: ${cat.title}` : cat.title,
      categoryId: cat.id,
      difficulty: isCustom ? difficulty : 'all',
      questionCount: isCustom ? Math.min(customCount, cat.questionCount) : null,
      timeLimitMinutes: isCustom && customTimeMinutes > 0 ? customTimeMinutes : null,
    });
  };

  const isOfficialSelected = modeChoice === 'official_exam';
  const isCustomSelected = modeChoice === 'custom_exam';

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

      {/* Ishlash rejimini tanlash: O'rganish / Rasmiy imtihon / Erkin imtihon (dizayn-tz.md 2-ekran) */}
      <section className="surface-card flex flex-col gap-3 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">{t('Ishlash rejimi')}</h2>
          <span className="text-xs font-medium" style={{ color: 'var(--matn-ikkinchi)' }}>
            {t("O'zingizga qulay formatni tanlang")}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {/* 1. O'rganish */}
          <button
            type="button"
            onClick={() => setModeChoice('learning')}
            className="flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] p-4 text-left transition-all"
            style={
              modeChoice === 'learning'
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
                backgroundColor: modeChoice === 'learning' ? 'var(--asosiy)' : 'var(--sirt)',
                color: modeChoice === 'learning' ? '#FFFFFF' : 'var(--matn-ikkinchi)',
                border: modeChoice === 'learning' ? 'none' : '1px solid var(--chegara)',
              }}
            >
              <BookOpen className="h-4 w-4" />
            </span>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold sm:text-base">{t("O'rganish")}</span>
                {modeChoice === 'learning' && (
                  <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--asosiy-matn)' }} />
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--matn-ikkinchi)' }}>
                {t("Har javobdan keyin darhol to'g'ri javob va YHQ qoida izohi chiqadi.")}
              </p>
            </div>
          </button>

          {/* 2. Rasmiy imtihon */}
          <button
            type="button"
            onClick={() => setModeChoice('official_exam')}
            className="flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] p-4 text-left transition-all"
            style={
              isOfficialSelected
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
                backgroundColor: isOfficialSelected ? 'var(--asosiy)' : 'var(--sirt)',
                color: isOfficialSelected ? '#FFFFFF' : 'var(--matn-ikkinchi)',
                border: isOfficialSelected ? 'none' : '1px solid var(--chegara)',
              }}
            >
              <ClipboardCheck className="h-4 w-4" />
            </span>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold sm:text-base">{t('Rasmiy imtihon')}</span>
                {isOfficialSelected && (
                  <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--asosiy-matn)' }} />
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--matn-ikkinchi)' }}>
                {t(
                  `${examSettings.question_count} savol · ${examSettings.time_limit_minutes} daq · ${examSettings.pass_threshold}/${examSettings.question_count} o'tish.`
                )}
              </p>
            </div>
          </button>

          {/* 3. Erkin imtihon */}
          <button
            type="button"
            onClick={() => setModeChoice('custom_exam')}
            className="flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] p-4 text-left transition-all"
            style={
              isCustomSelected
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
                backgroundColor: isCustomSelected ? 'var(--asosiy)' : 'var(--sirt)',
                color: isCustomSelected ? '#FFFFFF' : 'var(--matn-ikkinchi)',
                border: isCustomSelected ? 'none' : '1px solid var(--chegara)',
              }}
            >
              <SlidersHorizontal className="h-4 w-4" />
            </span>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold sm:text-base">{t('Erkin imtihon')}</span>
                {isCustomSelected && (
                  <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: 'var(--asosiy-matn)' }} />
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--matn-ikkinchi)' }}>
                {t("Savol soni, vaqt, kategoriya va qiyinlik darajasini o'zingiz tanlang.")}
              </p>
            </div>
          </button>
        </div>

        {/* Erkin imtihon parametrlari */}
        {isCustomSelected && (
          <div
            className="mt-1 grid grid-cols-1 gap-4 rounded-xl border p-4 md:grid-cols-3"
            style={{
              backgroundColor: 'var(--fon)',
              borderColor: 'var(--chegara)',
            }}
          >
            {/* Savollar soni */}
            <div className="flex flex-col gap-2">
              <span
                className="text-xs font-bold tracking-wide uppercase"
                style={{ color: 'var(--matn-ikkinchi)' }}
              >
                {t('Savollar soni')}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CUSTOM_COUNT_PRESETS.map((n) => {
                  const active = customCount === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setCustomCount(n)}
                      className="min-h-[36px] cursor-pointer rounded-lg border px-3 text-xs font-bold tabular-nums transition-colors"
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
                      {n}
                    </button>
                  );
                })}
              </div>
              <input
                type="number"
                min={1}
                max={Math.max(1, stats?.totalQuestions ?? 50)}
                value={customCount}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val)) setCustomCount(Math.max(1, Math.min(100, val)));
                }}
                aria-label={t('Savollar sonini kiriting')}
                className="input-field h-10 text-sm tabular-nums"
              />
            </div>

            {/* Vaqt limiti */}
            <div className="flex flex-col gap-2">
              <span
                className="text-xs font-bold tracking-wide uppercase"
                style={{ color: 'var(--matn-ikkinchi)' }}
              >
                {t('Vaqt limiti')}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CUSTOM_TIME_PRESETS.map((preset) => {
                  const active = customTimeMinutes === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setCustomTimeMinutes(preset.value)}
                      className="min-h-[36px] cursor-pointer rounded-lg border px-2.5 text-xs font-bold transition-colors"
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
                      {t(preset.label)}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0" style={{ color: 'var(--matn-ikkinchi)' }} />
                <input
                  type="number"
                  min={0}
                  max={180}
                  value={customTimeMinutes}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (!Number.isNaN(val)) setCustomTimeMinutes(Math.max(0, Math.min(180, val)));
                  }}
                  aria-label={t('Vaqt limiti (daqiqa, 0 — vaqtsiz)')}
                  className="input-field h-10 text-sm tabular-nums"
                />
                <span className="shrink-0 text-xs font-medium" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t('daq')}
                </span>
              </div>
            </div>

            {/* Qiyinlik darajasi */}
            <div className="flex flex-col gap-2">
              <span
                className="text-xs font-bold tracking-wide uppercase"
                style={{ color: 'var(--matn-ikkinchi)' }}
              >
                {t('Qiyinlik darajasi')}
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {DIFFICULTY_OPTIONS.map((opt) => {
                  const active = difficulty === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDifficulty(opt.value)}
                      className="min-h-[38px] cursor-pointer rounded-lg border px-3 text-xs font-bold transition-colors"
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
                      {t(opt.label)}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Rasmiy imtihon tanlanganda standart ma'lumot kartasi; aks holda 6 ta filtr */}
      {!isOfficialSelected && (
        <nav aria-label={t('Test filtrlari')} className="flex flex-wrap items-center gap-2">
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
      )}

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
      {!loading &&
        !isOfficialSelected &&
        (activeFilter === 'category' || activeFilter === 'road_signs') && (
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold">
                {activeFilter === 'category'
                  ? t('Mavzuni tanlang')
                  : t("Yo'l belgilari toifasini tanlang")}
              </h2>
              {selectedCategory && (
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId(null)}
                  className="cursor-pointer text-xs font-semibold underline"
                  style={{ color: 'var(--asosiy-matn)' }}
                >
                  {t('Barchasini tanlash')}
                </button>
              )}
            </div>

            {visibleCategories.length === 0 ? (
              <div className="surface-card rounded-2xl p-6 text-center text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
                {t("Hozircha bu bo'limda kategoriyalar topilmadi.")}
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {visibleCategories.map((cat) => {
                  const isSelected = selectedCategoryId === cat.id;
                  const countForDifficulty =
                    isCustomSelected && difficulty !== 'all' && stats
                      ? stats.questionMeta.filter(
                          (q) =>
                            q.category_id === cat.id &&
                            q.difficulty === difficulty &&
                            (activeFilter !== 'road_signs' || q.is_road_sign)
                        ).length
                      : cat.questionCount;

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
                              color:
                                countForDifficulty === 0
                                  ? 'var(--xato)'
                                  : 'var(--matn-ikkinchi)',
                              border: '1px solid var(--chegara)',
                            }}
                          >
                            {t(`${countForDifficulty} ta savol`)}
                          </span>
                        </div>
                        <p className="text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
                          {t(cat.description)}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={countForDifficulty === 0}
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
            )}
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
                    : isCustomSelected && difficulty !== 'all'
                      ? t("Bu kategoriya va qiyinlik darajasida savollar topilmadi")
                      : t("Ushbu bo'limda hali savollar topilmadi")}
              </h2>

              <p className="max-w-[46ch] text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
                {activeFilter === 'mistakes'
                  ? t(
                      "Test yechganingizda noto'g'ri javob berilgan savollar avtomatik shu yerda to'planadi."
                    )
                  : activeFilter === 'saved'
                    ? t(
                        'Test yechish paytida qiyin savollar tagidagi "Saqlash" tugmasini bosing — ular shu bo\'limda qayta chiqadi.'
                      )
                    : isCustomSelected && difficulty !== 'all'
                      ? t(
                          'Qiyinlik darajasini "Barchasi" ga o\'zgartiring yoki boshqa mavzuni tanlang.'
                        )
                      : t("Boshqa bo'limni tanlang yoki aralash testdan boshlang.")}
              </p>

              <div className="mt-1 flex flex-wrap justify-center gap-2.5">
                {isCustomSelected && difficulty !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setDifficulty('all')}
                    className="btn-secondary inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl px-5 text-sm font-semibold"
                  >
                    {t('Barcha qiyinliklarni tanlash')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onStartQuiz({
                      filterType: 'mixed',
                      mode: 'learning',
                      title: 'Aralash / tasodifiy test',
                    })
                  }
                  className="btn-primary inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl px-6 text-sm font-semibold"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {t('Testni boshlash')}
                </button>
              </div>
            </section>
          ) : (
            <section className="surface-card flex flex-col items-start justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:p-6">
              <div className="flex flex-col gap-1">
                <span
                  className="text-xs font-bold tracking-wide uppercase"
                  style={{ color: 'var(--asosiy-matn)' }}
                >
                  {isOfficialSelected
                    ? t('Rasmiy imtihon standarti')
                    : isCustomSelected
                      ? t('Erkin imtihon')
                      : t("O'rganish rejimi")}
                </span>
                <h2 className="text-lg font-bold sm:text-xl">
                  {isOfficialSelected
                    ? t('Rasmiy imtihon simulyatori')
                    : selectedCategory
                      ? t(selectedCategory.title)
                      : activeFilter === 'category'
                        ? t("Barcha mavzular bo'yicha test")
                        : t(currentHeading)}
                </h2>
                <p className="text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {isOfficialSelected
                    ? t(
                        `${availableCount} ta tasodifiy savol · ${examSettings.time_limit_minutes} daqiqa taymer · ${examSettings.pass_threshold}/${examSettings.question_count} o'tish chegarasi. Javoblar yakungacha serverda yashirin.`
                      )
                    : isCustomSelected
                      ? t(
                          `${effectiveCustomCount} ta savol (mavjud: ${availableCount}) · ${
                            customTimeMinutes > 0 ? `${customTimeMinutes} daqiqa taymer` : 'Vaqt cheklovisiz'
                          } · Qiyinlik: ${
                            DIFFICULTY_OPTIONS.find((d) => d.value === difficulty)?.label ?? 'Barchasi'
                          }.`
                        )
                      : t(`Tanlangan to'plamda ${availableCount} ta savol tayyor.`)}
                </p>
              </div>

              <button
                type="button"
                onClick={handleStart}
                className="btn-primary inline-flex min-h-[48px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-6 text-base font-semibold sm:w-auto"
              >
                <Play className="h-[18px] w-[18px] fill-current" />
                {isOfficialSelected
                  ? t('Rasmiy imtihonni boshlash')
                  : isCustomSelected
                    ? t('Erkin imtihonni boshlash')
                    : t('Testni boshlash')}
              </button>
            </section>
          )}
        </>
      )}
    </main>
  );
}
