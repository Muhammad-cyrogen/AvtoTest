import { Moon, Sun } from 'lucide-react';
import { useScript } from '../context/ScriptContext';
import type { ThemeMode } from '../hooks/useTheme';
import type { ScriptMode } from '../lib/transliterate';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onGoHome: () => void;
}

export function ScriptSwitcher({ compact = false }: { compact?: boolean }) {
  const { script, setScript, t } = useScript();

  const options: { value: ScriptMode; label: string }[] = [
    { value: 'uz_lat', label: 'UZ Lat' },
    { value: 'uz_kir', label: 'UZ Kir' },
  ];

  return (
    <div
      role="group"
      aria-label={t("Alifboni tanlash")}
      className="flex items-center rounded-full border p-0.5 text-xs font-semibold"
      style={{
        backgroundColor: 'var(--fon)',
        borderColor: 'var(--chegara)',
      }}
    >
      {options.map((opt) => {
        const active = script === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => setScript(opt.value)}
            className={`cursor-pointer rounded-full transition-colors ${
              compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1 text-xs'
            }`}
            style={
              active
                ? {
                    backgroundColor: 'var(--asosiy)',
                    color: '#FFFFFF',
                  }
                : {
                    color: 'var(--matn-ikkinchi)',
                  }
            }
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function Header({ theme, onToggleTheme, onGoHome }: HeaderProps) {
  const { t } = useScript();

  return (
    <header
      className="sticky top-0 z-20 h-16 border-b"
      style={{
        backgroundColor: 'var(--sirt)',
        borderColor: 'var(--chegara)',
      }}
    >
      <div className="mx-auto flex h-full w-full max-w-[1040px] items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6">
        <button
          type="button"
          onClick={onGoHome}
          className="flex cursor-pointer items-center gap-2 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:gap-2.5"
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
          <span className="font-[Nunito] text-base font-extrabold tracking-tight sm:text-xl">
            {t('Avto Akademiya')}
          </span>
        </button>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <ScriptSwitcher />

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={t(theme === 'dark' ? "Yorug' temaga o'tish" : "Tungi temaga o'tish")}
            title={t(theme === 'dark' ? "Yorug' tema" : 'Tungi tema')}
            className="btn-secondary flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl"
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
