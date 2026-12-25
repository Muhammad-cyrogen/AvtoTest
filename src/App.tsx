import { useCallback, useEffect, useRef, useState } from 'react';
import { FeedbackModal } from './components/FeedbackModal';
import { Header } from './components/Header';
import { useAuth } from './context/AuthContext';
import { useScript } from './context/ScriptContext';
import { useTheme } from './hooks/useTheme';
import {
  clearLocalGuestUsage,
  fetchSyncedGuestUsage,
  getLocalGuestUsage,
  recordLocalGuestAttempt,
} from './lib/guestLimit';
import { AdminGuardPage } from './pages/AdminGuardPage';
import { AuthPage, type AuthViewMode } from './pages/AuthPage';
import { CategoriesPage, type ModeSelection } from './pages/CategoriesPage';
import { HomePage } from './pages/HomePage';
import { ProfilePage } from './pages/ProfilePage';
import { QuizPage } from './pages/QuizPage';
import { ResultPage } from './pages/ResultPage';
import {
  abandonServerTestSession,
  fetchActiveTestSession,
  fetchDashboardSummary,
  getStoredActiveAttemptId,
} from './services/quizService';
import type { GuestUsage } from './types/auth';
import type {
  ActiveSessionData,
  Category,
  DashboardStats,
  QuizConfig,
  QuizResultData,
  TestFilterType,
} from './types/quiz';

type Screen = 'home' | 'categories' | 'quiz' | 'result' | 'auth' | 'profile' | 'admin';

const DEFAULT_EXAM_CONFIG: QuizConfig = {
  filterType: 'mixed',
  mode: 'exam',
  examSubtype: 'official',
  title: 'Rasmiy imtihon simulyatori',
};

function screenFromPathname(pathname: string): Screen {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/auth') return 'auth';
  if (clean === '/profile') return 'profile';
  if (clean === '/admin' || clean.startsWith('/admin/')) return 'admin';
  if (clean === '/categories') return 'categories';
  if (clean === '/quiz') return 'quiz';
  return 'home';
}

function pathForScreen(screen: Screen): string {
  switch (screen) {
    case 'auth':
      return '/auth';
    case 'profile':
      return '/profile';
    case 'admin':
      return '/admin';
    case 'categories':
      return '/categories';
    case 'quiz':
      return '/quiz';
    default:
      return '/';
  }
}

function configFromActiveSession(session: ActiveSessionData): QuizConfig {
  const a = session.attempt;
  return {
    filterType: a.filter_type,
    mode: a.mode,
    examSubtype: a.exam_subtype,
    categoryId: a.category_id,
    difficulty: a.difficulty_filter,
    questionCount: a.total_questions,
    timeLimitMinutes: a.time_limit_seconds ? Math.round(a.time_limit_seconds / 60) : null,
    title: a.title,
  };
}

export function App() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useScript();
  const { isAuthenticated, user, loading: authLoading, isPasswordRecovery } = useAuth();

  const initialPathScreen = screenFromPathname(window.location.pathname);
  const [screen, setScreen] = useState<Screen>(initialPathScreen === 'quiz' ? 'home' : initialPathScreen);
  const [authInitialMode, setAuthInitialMode] = useState<AuthViewMode>('signin');
  const [guestLimitReason, setGuestLimitReason] = useState<'exam' | 'questions' | null>(null);
  const postAuthTargetRef = useRef<Screen>('home');
  const shouldAutoRestoreQuizRef = useRef<boolean>(initialPathScreen === 'quiz');

  const [selectedFilter, setSelectedFilter] = useState<TestFilterType>('category');
  const [categoriesInitialMode, setCategoriesInitialMode] = useState<ModeSelection>('learning');
  const [quizConfig, setQuizConfig] = useState<QuizConfig>(DEFAULT_EXAM_CONFIG);
  const [resumeSession, setResumeSession] = useState<ActiveSessionData | null>(null);
  const [activeSessionBanner, setActiveSessionBanner] = useState<ActiveSessionData | null>(null);
  const [abandoningBanner, setAbandoningBanner] = useState(false);
  const [quizKey, setQuizKey] = useState(0);
  const [result, setResult] = useState<QuizResultData | null>(null);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [guestUsage, setGuestUsage] = useState<GuestUsage>(() => getLocalGuestUsage(null));
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  const navigateTo = useCallback((nextScreen: Screen, replace = false) => {
    setScreen(nextScreen);
    const nextPath = pathForScreen(nextScreen);
    if (window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState({}, '', nextPath);
      } else {
        window.history.pushState({}, '', nextPath);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const next = screenFromPathname(window.location.pathname);
      if (next === 'quiz' && !resumeSession) {
        setScreen('home');
      } else {
        setScreen(next);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [resumeSession]);

  useEffect(() => {
    if (isPasswordRecovery) {
      setAuthInitialMode('update_password');
      navigateTo('auth', true);
    }
  }, [isPasswordRecovery, navigateTo]);

  const checkActiveSession = useCallback(
    async (allowAutoRestore = false) => {
      try {
        const storedId = getStoredActiveAttemptId();
        const check = await fetchActiveTestSession(storedId);

        if (check.status === 'expired_finished') {
          setActiveSessionBanner(null);
          setResumeSession(null);
          setResult(check.result);
          navigateTo('result', true);
          return;
        }

        if (check.status === 'active') {
          setActiveSessionBanner(check.session);
          if (allowAutoRestore) {
            setResumeSession(check.session);
            setQuizConfig(configFromActiveSession(check.session));
            setQuizKey((prev) => prev + 1);
            navigateTo('quiz', true);
          }
          return;
        }

        setActiveSessionBanner(null);
        if (allowAutoRestore) {
          navigateTo('home', true);
        }
      } catch {
        // Faol sessiyani tekshirish xatosi asosiy ekranni bloklamaydi
      }
    },
    [navigateTo]
  );

  const loadDashboard = useCallback(async () => {
    setDashboardLoading(true);
    setDashboardError(null);
    try {
      const summary = await fetchDashboardSummary();
      setCategories(summary.categories);
      setStats(summary.stats);
      if (!isAuthenticated) {
        const synced = await fetchSyncedGuestUsage(summary.stats.examSettings);
        setGuestUsage(synced);
      }
    } catch (err) {
      setDashboardError(
        err instanceof Error
          ? err.message
          : "Ma'lumotlarni yuklab bo'lmadi. Internetni tekshirib qayta urinib ko'ring."
      );
    } finally {
      setDashboardLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (authLoading) return;
    if (isAuthenticated) {
      clearLocalGuestUsage();
      setGuestLimitReason(null);
    }
    void loadDashboard();

    const shouldRestore = shouldAutoRestoreQuizRef.current;
    shouldAutoRestoreQuizRef.current = false;
    void checkActiveSession(shouldRestore);
  }, [authLoading, isAuthenticated, user?.id, loadDashboard, checkActiveSession]);

  const openAuth = useCallback(
    (
      mode: AuthViewMode = 'signin',
      reason: 'exam' | 'questions' | null = null,
      target: Screen = 'home'
    ) => {
      setAuthInitialMode(mode);
      setGuestLimitReason(reason);
      postAuthTargetRef.current = target;
      navigateTo('auth');
    },
    [navigateTo]
  );

  const openProfile = useCallback(() => {
    if (!isAuthenticated) {
      openAuth('signin', null, 'profile');
      return;
    }
    navigateTo('profile');
  }, [isAuthenticated, navigateTo, openAuth]);

  const openAdmin = useCallback(() => {
    navigateTo('admin');
  }, [navigateTo]);

  const startQuiz = useCallback(
    (config: QuizConfig) => {
      if (!isAuthenticated && guestUsage.limitReached) {
        openAuth('signup', guestUsage.reason ?? 'questions', 'home');
        return;
      }
      setResumeSession(null);
      setActiveSessionBanner(null);
      setQuizConfig(config);
      setResult(null);
      setQuizKey((prev) => prev + 1);
      navigateTo('quiz');
    },
    [guestUsage.limitReached, guestUsage.reason, isAuthenticated, navigateTo, openAuth]
  );

  const handleResumeSession = useCallback(
    async (attemptId?: string) => {
      try {
        const targetId = attemptId ?? activeSessionBanner?.attempt.id ?? null;
        const check = await fetchActiveTestSession(targetId);

        if (check.status === 'expired_finished') {
          setActiveSessionBanner(null);
          setResumeSession(null);
          setResult(check.result);
          navigateTo('result');
          void loadDashboard();
          return;
        }

        if (check.status === 'active') {
          setResumeSession(check.session);
          setQuizConfig(configFromActiveSession(check.session));
          setResult(null);
          setQuizKey((prev) => prev + 1);
          navigateTo('quiz');
          return;
        }

        setActiveSessionBanner(null);
      } catch {
        setActiveSessionBanner(null);
      }
    },
    [activeSessionBanner?.attempt.id, loadDashboard, navigateTo]
  );

  const handleAbandonActiveBanner = useCallback(async () => {
    const targetId = activeSessionBanner?.attempt.id;
    if (!targetId || abandoningBanner) return;
    setAbandoningBanner(true);
    try {
      const res = await abandonServerTestSession(targetId);
      setActiveSessionBanner(null);
      setResumeSession(null);
      if (res.status === 'expired_finished') {
        setResult(res.result);
        navigateTo('result');
      }
      void loadDashboard();
    } catch {
      // ignore
    } finally {
      setAbandoningBanner(false);
    }
  }, [abandoningBanner, activeSessionBanner?.attempt.id, loadDashboard, navigateTo]);

  const openFilter = useCallback(
    (filterType: TestFilterType, initialMode: ModeSelection = 'learning') => {
      setSelectedFilter(filterType);
      setCategoriesInitialMode(initialMode);
      navigateTo('categories');
    },
    [navigateTo]
  );

  const goHome = useCallback(() => {
    setResumeSession(null);
    navigateTo('home');
    void loadDashboard();
    void checkActiveSession(false);
  }, [checkActiveSession, loadDashboard, navigateTo]);

  const handleAbandonQuizExit = useCallback(() => {
    setActiveSessionBanner(null);
    setResumeSession(null);
    navigateTo('home');
    void loadDashboard();
  }, [loadDashboard, navigateTo]);

  const handleFinish = useCallback(
    (data: QuizResultData) => {
      setActiveSessionBanner(null);
      setResumeSession(null);
      if (!isAuthenticated && data.status === 'yakunlandi') {
        const updatedGuest = recordLocalGuestAttempt({
          answeredCount: data.totalQuestions,
          isExam: data.config.mode === 'exam',
          examSettings: stats?.examSettings,
        });
        setGuestUsage(updatedGuest);
      }
      setResult(data);
      navigateTo('result', true);
      void loadDashboard();
    },
    [isAuthenticated, loadDashboard, navigateTo, stats?.examSettings]
  );

  const handlePracticeMistakes = useCallback(
    (wrongQuestionIds: string[]) => {
      startQuiz({
        filterType: 'mistakes',
        mode: 'learning',
        title: 'Xatolar ustida ishlash',
        questionIds: wrongQuestionIds,
      });
    },
    [startQuiz]
  );

  const handleAuthSuccess = useCallback(() => {
    setGuestLimitReason(null);
    const target = postAuthTargetRef.current || 'home';
    postAuthTargetRef.current = 'home';
    navigateTo(target, true);
    void loadDashboard();
    void checkActiveSession(false);
  }, [checkActiveSession, loadDashboard, navigateTo]);

  const handleViewAttemptResult = useCallback(
    (attemptResult: QuizResultData) => {
      setResult(attemptResult);
      navigateTo('result');
    },
    [navigateTo]
  );

  if (screen === 'quiz') {
    return (
      <QuizPage
        key={quizKey}
        config={quizConfig}
        initialSession={resumeSession}
        theme={theme}
        onToggleTheme={toggleTheme}
        onPauseExit={goHome}
        onAbandonExit={handleAbandonQuizExit}
        onFinish={handleFinish}
        onGuestLimitReached={(reason) => openAuth('signup', reason, 'home')}
        onSavedChange={() => void loadDashboard()}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        onGoHome={goHome}
        onOpenAuth={() => openAuth('signin', null, 'home')}
        onOpenProfile={openProfile}
        onOpenAdmin={openAdmin}
      />

      {screen === 'home' && (
        <HomePage
          stats={stats}
          loading={dashboardLoading}
          error={dashboardError}
          isAuthenticated={isAuthenticated}
          guestUsage={isAuthenticated ? null : guestUsage}
          activeSession={activeSessionBanner}
          abandoningSession={abandoningBanner}
          onRetryLoad={() => void loadDashboard()}
          onStartQuickExam={() =>
            startQuiz({
              ...DEFAULT_EXAM_CONFIG,
              questionCount: stats?.examSettings.question_count ?? 20,
              timeLimitMinutes: stats?.examSettings.time_limit_minutes ?? 25,
            })
          }
          onOpenCustomExam={() => openFilter('mixed', 'custom_exam')}
          onOpenFilter={(filterType) => openFilter(filterType, 'learning')}
          onOpenAuth={(mode) => openAuth(mode ?? 'signin', null, 'home')}
          onResumeActiveSession={() => void handleResumeSession()}
          onAbandonActiveSession={() => void handleAbandonActiveBanner()}
        />
      )}

      {screen === 'categories' && (
        <CategoriesPage
          initialFilter={selectedFilter}
          initialMode={categoriesInitialMode}
          categories={categories}
          stats={stats}
          loading={dashboardLoading}
          error={dashboardError}
          onRetryLoad={() => void loadDashboard()}
          onBack={goHome}
          onStartQuiz={startQuiz}
        />
      )}

      {screen === 'result' && result && (
        <ResultPage
          result={result}
          theme={theme}
          isAuthenticated={isAuthenticated}
          onRetry={() => startQuiz(result.config)}
          onPracticeMistakes={handlePracticeMistakes}
          onGoHome={goHome}
          onOpenAuth={(mode) => openAuth(mode ?? 'signup', null, 'profile')}
          onSavedChange={() => void loadDashboard()}
        />
      )}

      {screen === 'auth' && (
        <AuthPage
          initialMode={authInitialMode}
          guestLimitReason={guestLimitReason}
          onBack={goHome}
          onAuthSuccess={handleAuthSuccess}
        />
      )}

      {screen === 'profile' &&
        (authLoading ? (
          <main className="mx-auto flex w-full max-w-[1040px] flex-1 items-center justify-center px-4 py-12">
            <div
              className="surface-card h-[160px] w-full max-w-[600px] animate-pulse rounded-2xl"
              style={{ backgroundColor: 'var(--skelet)' }}
            />
          </main>
        ) : isAuthenticated ? (
          <ProfilePage
            onBack={goHome}
            onStartQuiz={startQuiz}
            onViewAttemptResult={handleViewAttemptResult}
            onResumeAttempt={(attemptId) => void handleResumeSession(attemptId)}
            onOpenAdmin={openAdmin}
            onSignedOut={goHome}
            onDashboardChanged={() => void loadDashboard()}
          />
        ) : (
          <AuthPage
            initialMode="signin"
            guestLimitReason={null}
            onBack={goHome}
            onAuthSuccess={() => navigateTo('profile', true)}
          />
        ))}

      {screen === 'admin' && (
        <AdminGuardPage
          onGoHome={goHome}
          onOpenAuth={() => openAuth('signin', null, 'admin')}
          onDataChanged={() => void loadDashboard()}
        />
      )}

      <footer
        className="mt-auto border-t py-4"
        style={{
          backgroundColor: 'var(--sirt)',
          borderColor: 'var(--chegara)',
        }}
      >
        <div
          className="mx-auto flex w-full max-w-[1040px] flex-col items-center justify-between gap-2 px-4 text-center text-xs sm:flex-row sm:px-6 sm:text-left"
          style={{ color: 'var(--matn-ikkinchi)' }}
        >
          <p>
            {t(
              "Bu rasmiy davlat imtihoni emas — nazariy imtihonga tayyorlanish uchun o'quv simulyatori."
            )}
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="cursor-pointer font-semibold underline-offset-2 hover:underline"
              style={{ color: 'var(--asosiy-matn)' }}
            >
              {t('Fikr va taklif yuborish')}
            </button>
            <span aria-hidden="true">·</span>
            <p>{t('© 2026 Avto Akademiya')}</p>
          </div>
        </div>
      </footer>

      {feedbackOpen && <FeedbackModal page={screen} onClose={() => setFeedbackOpen(false)} />}
    </div>
  );
}

export default App;
