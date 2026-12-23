import { useState } from 'react';
import { Header } from './components/Header';
import { useTheme } from './hooks/useTheme';
import { HomePage } from './pages/HomePage';
import { QuizPage } from './pages/QuizPage';
import { ResultPage } from './pages/ResultPage';
import type { QuizResultData } from './types/quiz';

type Screen = 'home' | 'quiz' | 'result';

export function App() {
  const { theme, toggleTheme } = useTheme();
  const [screen, setScreen] = useState<Screen>('home');
  const [quizKey, setQuizKey] = useState(0);
  const [result, setResult] = useState<QuizResultData | null>(null);

  const startQuiz = () => {
    setResult(null);
    setQuizKey((prev) => prev + 1);
    setScreen('quiz');
  };

  const handleFinish = (data: QuizResultData) => {
    setResult(data);
    setScreen('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (screen === 'quiz') {
    return (
      <QuizPage
        key={quizKey}
        theme={theme}
        onToggleTheme={toggleTheme}
        onExit={() => setScreen('home')}
        onFinish={handleFinish}
      />
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        onGoHome={() => setScreen('home')}
      />

      {screen === 'home' && <HomePage onStartQuiz={startQuiz} />}

      {screen === 'result' && result && (
        <ResultPage
          result={result}
          onRetry={startQuiz}
          onGoHome={() => setScreen('home')}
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
            Bu rasmiy davlat imtihoni emas — nazariy imtihonga tayyorlanish uchun o&apos;quv
            simulyatori.
          </p>
          <p>© 2026 Avto Akademiya</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
