import { useCallback, useEffect, useRef, useState } from 'react';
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
import { CategoriesPage } from './pages/CategoriesPage';
import { HomePage } from './pages/HomePage';
import { ProfilePage } from './pages/ProfilePage';
import { QuizPage } from './pages/QuizPage';
import { ResultPage } from './pages/ResultPage';
import { fetchDashboardSummary } from './services/quizService';
import type { GuestUsage } from './types/auth';
import type {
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
  title: 'Rasmiy imtihon simulyatori',
};

function screenFromPathname(pathname: string): Screen {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/auth') return 'auth';
  if (clean === '/profile') return 'profile';
  if (clean === '/admin' || clean.startsWith('/admin/')) return 'admin';
  if (clean === '/categories') return 'categories';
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
    default:
      return '/';
  }
}

export function App() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useScript();
  const { isAuthenticated, user, loading: authLoading, isPasswordRecovery } = useAuth();

  const [screen, setScreen] = useState<Screen>(() => screenFromPathname(window.location.pathname));
  const [authInitialMode, setAuthInitialMode] = useState<AuthViewMode>('signin');
  const [guestLimitReason, setGuestLimitReason] = useState<'exam' | 'questions' | null>(null);
  const postAuthTargetRef = useRef<Screen>('home');

  const [selectedFilter, setSelectedFilter] = useState<TestFilterType>('category');
  const [quizConfig, setQuizConfig] = useState<QuizConfig>(DEFAULT_EXAM_CONFIG);
  const [quizKey, setQuizKey] = useState(0);
  const [result, setResult] = useState<QuizResultData | null>(null);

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
      setScreen(screenFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (isPasswordRecovery) {
      setAuthInitialMode('update_password');
      navigateTo('auth', true);
    }
  }, [isPasswordRecovery, navigateTo]);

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
  }, [authLoading, isAuthenticated, user?.id, loadDashboard]);

  const openAuth = useCallback(
    (mode: AuthViewMode = 'signin', reason: 'exam' | 'questions' | null = null, target: Screen = 'home') => {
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
      setQuizConfig(config);
      setResult(null);
      setQuizKey((prev) => prev + 1);
      setScreen('quiz');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [guestUsage.limitReached, guestUsage.reason, isAuthenticated, openAuth]
  );

  const openFilter = useCallback(
    (filterType: TestFilterType) => {
      setSelectedFilter(filterType);
      navigateTo('categories');
    },
    [navigateTo]
  );

  const goHome = useCallback(() => {
    navigateTo('home');
    void loadDashboard();
  }, [loadDashboard, navigateTo]);

  const handleFinish = useCallback(
    (data: QuizResultData) => {
      if (!isAuthenticated) {
        const updatedGuest = recordLocalGuestAttempt({
          answeredCount: data.totalQuestions,
          isExam: data.config.mode === 'exam',
          examSettings: stats?.examSettings,
        });
        setGuestUsage(updatedGuest);
      }
      setResult(data);
      setScreen('result');
      void loadDashboard();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [isAuthenticated, loadDashboard, stats?.examSettings]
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
  }, [loadDashboard, navigateTo]);

  const handleViewAttemptResult = useCallback((attemptResult: QuizResultData) => {
    setResult(attemptResult);
    setScreen('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  if (screen === 'quiz') {
    const remainingQuestions = !isAuthenticated
      ? Math.max(0, guestUsage.questionLimit - guestUsage.answeredQuestions)
      : null;

    return (
      <QuizPage
        key={quizKey}
        config={quizConfig}
        theme={theme}
        isGuest={!isAuthenticated}
        guestRemainingQuestions={remainingQuestions}
        onToggleTheme={toggleTheme}
        onExit={goHome}
        onFinish={handleFinish}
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
      />

      {screen === 'home' && (
        <HomePage
          stats={stats}
          loading={dashboardLoading}
          error={dashboardError}
          isAuthenticated={isAuthenticated}
          guestUsage={isAuthenticated ? null : guestUsage}
          onRetryLoad={() => void loadDashboard()}
          onStartQuickExam={() => startQuiz(DEFAULT_EXAM_CONFIG)}
          onOpenFilter={openFilter}
          onOpenAuth={(mode) => openAuth(mode ?? 'signin', null, 'home')}
        />
      )}

      {screen === 'categories' && (
        <CategoriesPage
          initialFilter={selectedFilter}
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
          <p>{t('© 2026 Avto Akademiya')}</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
