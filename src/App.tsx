import { useCallback, useEffect, useState } from 'react';
import { Header } from './components/Header';
import { useScript } from './context/ScriptContext';
import { useTheme } from './hooks/useTheme';
import { CategoriesPage } from './pages/CategoriesPage';
import { HomePage } from './pages/HomePage';
import { QuizPage } from './pages/QuizPage';
import { ResultPage } from './pages/ResultPage';
import { fetchDashboardSummary } from './services/quizService';
import type {
  Category,
  DashboardStats,
  QuizConfig,
  QuizResultData,
  TestFilterType,
} from './types/quiz';

type Screen = 'home' | 'categories' | 'quiz' | 'result';

const DEFAULT_EXAM_CONFIG: QuizConfig = {
  filterType: 'mixed',
  mode: 'exam',
  title: 'Rasmiy imtihon simulyatori',
};

export function App() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useScript();

  const [screen, setScreen] = useState<Screen>('home');
  const [selectedFilter, setSelectedFilter] = useState<TestFilterType>('category');
  const [quizConfig, setQuizConfig] = useState<QuizConfig>(DEFAULT_EXAM_CONFIG);
  const [quizKey, setQuizKey] = useState(0);
  const [result, setResult] = useState<QuizResultData | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setDashboardLoading(true);
    setDashboardError(null);
    try {
      const summary = await fetchDashboardSummary();
      setCategories(summary.categories);
      setStats(summary.stats);
    } catch (err) {
      setDashboardError(
        err instanceof Error
          ? err.message
          : "Ma'lumotlarni yuklab bo'lmadi. Internetni tekshirib qayta urinib ko'ring."
      );
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const startQuiz = useCallback((config: QuizConfig) => {
    setQuizConfig(config);
    setResult(null);
    setQuizKey((prev) => prev + 1);
    setScreen('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openFilter = useCallback((filterType: TestFilterType) => {
    setSelectedFilter(filterType);
    setScreen('categories');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const goHome = useCallback(() => {
    setScreen('home');
    void loadDashboard();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [loadDashboard]);

  const handleFinish = useCallback(
    (data: QuizResultData) => {
      setResult(data);
      setScreen('result');
      void loadDashboard();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [loadDashboard]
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

  if (screen === 'quiz') {
    return (
      <QuizPage
        key={quizKey}
        config={quizConfig}
        theme={theme}
        onToggleTheme={toggleTheme}
        onExit={goHome}
        onFinish={handleFinish}
        onSavedChange={() => void loadDashboard()}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header theme={theme} onToggleTheme={toggleTheme} onGoHome={goHome} />

      {screen === 'home' && (
        <HomePage
          stats={stats}
          loading={dashboardLoading}
          error={dashboardError}
          onRetryLoad={() => void loadDashboard()}
          onStartQuickExam={() => startQuiz(DEFAULT_EXAM_CONFIG)}
          onOpenFilter={openFilter}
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
          onRetry={() => startQuiz(result.config)}
          onPracticeMistakes={handlePracticeMistakes}
          onGoHome={goHome}
          onSavedChange={() => void loadDashboard()}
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
