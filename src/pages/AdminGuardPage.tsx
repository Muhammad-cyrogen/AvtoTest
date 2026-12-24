import { Home, LogIn, ShieldCheck, ShieldOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useScript } from '../context/ScriptContext';

interface AdminGuardPageProps {
  onGoHome: () => void;
  onOpenAuth: () => void;
}

export function AdminGuardPage({ onGoHome, onOpenAuth }: AdminGuardPageProps) {
  const { t } = useScript();
  const { loading, isAuthenticated, isAdmin, profile } = useAuth();

  if (loading) {
    return (
      <main className="mx-auto flex w-full max-w-[1040px] flex-1 items-center justify-center px-4 py-12">
        <div className="surface-card flex w-full max-w-[480px] flex-col items-center gap-3 rounded-2xl p-8 text-center">
          <div
            className="h-12 w-12 animate-pulse rounded-2xl"
            style={{ backgroundColor: 'var(--skelet)' }}
          />
          <div
            className="h-5 w-48 animate-pulse rounded-md"
            style={{ backgroundColor: 'var(--skelet)' }}
          />
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="mx-auto flex w-full max-w-[1040px] flex-1 items-center justify-center px-4 py-12">
        <section className="surface-card flex w-full max-w-[480px] flex-col items-center gap-4 rounded-2xl p-7 text-center">
          <span
            className="flex h-14 w-14 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: 'var(--urgu-fon)',
              color: 'var(--urgu)',
            }}
          >
            <ShieldOff className="h-7 w-7" />
          </span>
          <h1 className="text-2xl font-extrabold">{t('Admin paneliga kirish talab qilinadi')}</h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--matn-ikkinchi)' }}>
            {t("Ushbu bo'lim faqat administratorlar uchun. Davom etish uchun admin hisobingiz bilan kiring.")}
          </p>
          <div className="flex w-full flex-col gap-2.5 pt-2 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={onOpenAuth}
              className="btn-primary inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold"
            >
              <LogIn className="h-4 w-4" />
              {t('Hisobga kirish')}
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="btn-secondary inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold"
            >
              <Home className="h-4 w-4" />
              {t('Bosh sahifaga')}
            </button>
          </div>
        </section>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="mx-auto flex w-full max-w-[1040px] flex-1 items-center justify-center px-4 py-12">
        <section className="surface-card flex w-full max-w-[500px] flex-col items-center gap-4 rounded-2xl p-7 text-center">
          <span
            className="flex h-14 w-14 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: 'var(--xato-fon)',
              color: 'var(--xato)',
            }}
          >
            <ShieldOff className="h-7 w-7" />
          </span>
          <h1 className="text-2xl font-extrabold">{t("Kirishga ruxsat yo'q (403)")}</h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--matn-ikkinchi)' }}>
            {t(
              `Admin paneli marshrutlari faqat administrator roliga ochiq. Sizning joriy rolingiz: "${profile?.role ?? 'user'}".`
            )}
          </p>
          <button
            type="button"
            onClick={onGoHome}
            className="btn-primary mt-1 inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold"
          >
            <Home className="h-4 w-4" />
            {t('Bosh sahifaga qaytish')}
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-[1040px] flex-1 items-center justify-center px-4 py-12">
      <section className="surface-card flex w-full max-w-[560px] flex-col items-center gap-4 rounded-2xl p-8 text-center">
        <span
          className="flex h-14 w-14 items-center justify-center rounded-2xl"
          style={{
            backgroundColor: 'var(--muvaffaqiyat-fon)',
            color: 'var(--muvaffaqiyat)',
          }}
        >
          <ShieldCheck className="h-7 w-7" />
        </span>
        <h1 className="text-2xl font-extrabold">{t('Admin paneli tasdiqlandi')}</h1>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--matn-ikkinchi)' }}>
          {t(
            "Sizning hisobingizda admin roli mavjud va RLS ruxsatlari faol. Savollar bazasini boshqarish, Excel/CSV import va shikoyatlar bo'limi SPRINT 5'da shu sahifaga qo'shiladi."
          )}
        </p>
        <button
          type="button"
          onClick={onGoHome}
          className="btn-secondary mt-1 inline-flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold"
        >
          <Home className="h-4 w-4" />
          {t('Bosh sahifaga')}
        </button>
      </section>
    </main>
  );
}
