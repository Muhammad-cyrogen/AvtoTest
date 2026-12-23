import { Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onGoHome: () => void;
}

export function Header({ theme, onToggleTheme, onGoHome }: HeaderProps) {
  return (
    <header
      className="sticky top-0 z-20 h-16 border-b"
      style={{
        backgroundColor: 'var(--sirt)',
        borderColor: 'var(--chegara)',
      }}
    >
      <div className="mx-auto flex h-full w-full max-w-[1040px] items-center justify-between gap-3 px-4 sm:px-6">
        <button
          type="button"
          onClick={onGoHome}
          className="flex cursor-pointer items-center gap-2.5 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: 'var(--asosiy)' }}
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <circle cx="12" cy="12" r="2" />
              <path d="M12 14v7" />
              <path d="M10.2 13L4.5 9.5" />
              <path d="M13.8 13l5.7-3.5" />
            </svg>
          </span>
          <span className="font-[Nunito] text-lg font-extrabold tracking-tight sm:text-xl">
            Avto Akademiya
          </span>
        </button>

        <div className="flex items-center gap-2.5">
          <div
            className="hidden items-center rounded-full border p-1 text-xs font-semibold sm:flex"
            style={{
              backgroundColor: 'var(--fon)',
              borderColor: 'var(--chegara)',
            }}
            aria-label="Alifbo ko'rsatkichi"
          >
            <span
              className="rounded-full px-2.5 py-1 text-white"
              style={{ backgroundColor: 'var(--asosiy)' }}
            >
              UZ Lat
            </span>
            <span
              className="px-2.5 py-1 opacity-60"
              style={{ color: 'var(--matn-ikkinchi)' }}
              title="UZ Kirill transliteratsiyasi keyingi sprintda ulanadi"
            >
              UZ Kir
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? "Yorug' temaga o'tish" : "Tungi temaga o'tish"}
            title={theme === 'dark' ? "Yorug' tema" : 'Tungi tema'}
            className="btn-secondary flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl"
          >
            {theme === 'dark' ? (
              <Sun className="h-[18px] w-[18px]" style={{ color: 'var(--urgu)' }} />
            ) : (
              <Moon className="h-[18px] w-[18px]" style={{ color: 'var(--matn)' }} />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
