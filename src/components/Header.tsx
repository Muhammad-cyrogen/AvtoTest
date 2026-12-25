import { LogIn, Moon, ShieldCheck, Sun, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useScript } from '../context/ScriptContext';
import type { ThemeMode } from '../hooks/useTheme';
import type { ScriptMode } from '../lib/transliterate';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onGoHome: () => void;
  onOpenAuth: () => void;
  onOpenProfile: () => void;
  onOpenAdmin?: () => void;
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
            className={`cursor-pointer rounded-full whitespace-nowrap transition-colors ${
              compact ? 'px-1.5 py-1 text-[11px] sm:px-2' : 'px-2.5 py-1 text-xs'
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

export function Header({
  theme,
  onToggleTheme,
  onGoHome,
  onOpenAuth,
  onOpenProfile,
  onOpenAdmin,
}: HeaderProps) {
  const { t } = useScript();
  const { isAuthenticated, isAdmin, profile, user, loading } = useAuth();

  const shortName =
    profile?.full_name?.trim().split(/\s+/)[0] || user?.email?.split('@')[0] || 'Kabinet';

  return (
    <header
      className="sticky top-0 z-20 h-16 border-b"
      style={{
        backgroundColor: 'var(--sirt)',
        borderColor: 'var(--chegara)',
      }}
    >
      <div className="mx-auto flex h-full w-full max-w-[1040px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
        <button
          type="button"
          onClick={onGoHome}
          className="flex min-w-0 cursor-pointer items-center gap-2 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:gap-2.5"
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
          <span className="truncate font-[Nunito] text-sm font-extrabold tracking-tight sm:text-xl">
            {t('Avto Akademiya')}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <ScriptSwitcher compact />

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

          {!loading && isAuthenticated && isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              aria-label={t('Admin paneli')}
              className="btn-secondary inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 text-sm font-semibold sm:px-3"
              style={{ color: 'var(--muvaffaqiyat)' }}
            >
              <ShieldCheck className="h-4 w-4" />
              <span className="hidden sm:inline">{t('Admin')}</span>
            </button>
          )}

          {!loading &&
            (isAuthenticated ? (
              <button
                type="button"
                onClick={onOpenProfile}
                aria-label={t('Shaxsiy kabinet')}
                className="btn-secondary inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl px-2.5 text-sm font-semibold sm:px-3.5"
              >
                {profile?.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={shortName}
                    className="h-6 w-6 rounded-full object-cover"
                  />
                ) : (
                  <span
                    className="flex h-6 w-6 items-center justify-center rounded-full text-white"
                    style={{ backgroundColor: 'var(--asosiy)' }}
                  >
                    <User className="h-3.5 w-3.5" />
                  </span>
                )}
                <span className="hidden max-w-[110px] truncate sm:inline">{shortName}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="btn-secondary inline-flex h-10 shrink-0 cursor-pointer items-center gap-1 rounded-xl px-2.5 text-xs font-semibold sm:gap-1.5 sm:px-3.5 sm:text-sm"
              >
                <LogIn className="h-4 w-4 shrink-0" style={{ color: 'var(--asosiy-matn)' }} />
                <span>{t('Kirish')}</span>
              </button>
            ))}
        </div>
      </div>
    </header>
  );
}
