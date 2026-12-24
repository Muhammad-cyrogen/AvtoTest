import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldAlert,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useScript } from '../context/ScriptContext';
import {
  requestPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
  updatePassword,
} from '../services/authService';

export type AuthViewMode = 'signin' | 'signup' | 'reset' | 'update_password';

interface AuthPageProps {
  initialMode?: AuthViewMode;
  guestLimitReason?: 'exam' | 'questions' | null;
  onBack: () => void;
  onAuthSuccess: () => void;
}

export function AuthPage({
  initialMode = 'signin',
  guestLimitReason = null,
  onBack,
  onAuthSuccess,
}: AuthPageProps) {
  const { t } = useScript();
  const { isPasswordRecovery, clearPasswordRecovery } = useAuth();

  const [mode, setMode] = useState<AuthViewMode>(
    isPasswordRecovery ? 'update_password' : initialMode
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isPasswordRecovery) {
      setMode('update_password');
    }
  }, [isPasswordRecovery]);

  const switchMode = (nextMode: AuthViewMode) => {
    setMode(nextMode);
    setError(null);
    setInfoMessage(null);
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setInfoMessage(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google orqali kirishda xato yuz berdi.");
      setGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);

    if (mode === 'update_password') {
      if (password.length < 6) {
        setError("Yangi parol kamida 6 ta belgidan iborat bo'lishi kerak.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Parollar bir-biriga mos kelmadi.");
        return;
      }
      setSubmitting(true);
      try {
        await updatePassword(password);
        clearPasswordRecovery();
        setInfoMessage("Parolingiz muvaffaqiyatli yangilandi!");
        setTimeout(() => {
          onAuthSuccess();
        }, 900);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Parolni yangilab bo'lmadi.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      setError("To'g'ri email manzilini kiriting.");
      return;
    }

    if (mode === 'reset') {
      setSubmitting(true);
      try {
        await requestPasswordReset(email);
        setInfoMessage(
          "Parolni tiklash havolasi emailingizga yuborildi. Pochtangizni (va Spam papkasini) tekshiring."
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "Tiklash havolasini yuborib bo'lmadi.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (password.length < 6) {
      setError("Parol kamida 6 ta belgidan iborat bo'lishi kerak.");
      return;
    }

    if (mode === 'signup') {
      if (fullName.trim().length < 2) {
        setError("Ismingizni kiriting (kamida 2 ta harf).");
        return;
      }
      setSubmitting(true);
      try {
        const res = await signUpWithEmail({
          fullName,
          email,
          password,
        });
        if (res.needsEmailConfirmation) {
          setInfoMessage(
            "Hisob yaratildi! Davom etish uchun emailingizga yuborilgan tasdiqlash havolasini bosing."
          );
        } else {
          onAuthSuccess();
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Ro'yxatdan o'tishda xato yuz berdi.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Sign in
    setSubmitting(true);
    try {
      await signInWithEmail(email, password);
      onAuthSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kirishda xato yuz berdi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col items-center px-4 py-6 sm:px-6 sm:py-10">
      <div className="w-full max-w-[460px]">
        <button
          type="button"
          onClick={onBack}
          className="btn-secondary mb-5 inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('Bosh sahifaga')}
        </button>

        {/* Mehmon limiti tugaganda tushuntirish bloki (dizayn-tz.md 6-ekran) */}
        {guestLimitReason && (
          <div
            className="mb-4 flex items-start gap-3 rounded-2xl border border-l-4 p-4"
            style={{
              backgroundColor: 'var(--urgu-fon)',
              borderColor: 'var(--urgu-chegara)',
              borderLeftColor: 'var(--urgu)',
            }}
          >
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--urgu)' }} />
            <div className="text-sm leading-relaxed">
              <p className="font-bold" style={{ color: 'var(--urgu)' }}>
                {t('Mehmon sinov limiti tugadi')}
              </p>
              <p className="mt-1">
                {guestLimitReason === 'exam'
                  ? t(
                      "Siz 1 ta bepul sinov imtihonidan foydalandingiz. Cheksiz testlar yechish va barcha natijalaringizni saqlab qolish uchun hisobingizga kiring yoki bepul ro'yxatdan o'ting."
                    )
                  : t(
                      "Siz 20 ta bepul sinov savolini ishladingiz. Cheksiz mashq qilish, xatolar ustida ishlash va statistikangizni saqlash uchun bepul ro'yxatdan o'ting."
                    )}
              </p>
            </div>
          </div>
        )}

        <section className="surface-card flex flex-col gap-5 rounded-2xl p-6 sm:p-7">
          {/* Sarlavha */}
          <div className="flex flex-col gap-1.5 text-center">
            <h1 className="text-2xl font-extrabold">
              {mode === 'signin'
                ? t('Hisobga kirish')
                : mode === 'signup'
                  ? t("Bepul ro'yxatdan o'tish")
                  : mode === 'reset'
                    ? t('Parolni tiklash')
                    : t("Yangi parol o'rnatish")}
            </h1>
            <p className="text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
              {mode === 'signin'
                ? t("Cheksiz YHQ testlari va shaxsiy statistikangizni davom ettiring.")
                : mode === 'signup'
                  ? t("Natijalaringiz, xatolaringiz va saqlangan savollaringiz saqlanib qoladi.")
                  : mode === 'reset'
                    ? t("Email manzilingizni kiriting — tiklash havolasini yuboramiz.")
                    : t("Hisobingiz uchun yangi ishonchli parol kiriting.")}
            </p>
          </div>

          {/* Kirish / Ro'yxatdan o'tish tablari */}
          {(mode === 'signin' || mode === 'signup') && (
            <div
              className="grid grid-cols-2 rounded-xl border p-1"
              style={{
                backgroundColor: 'var(--fon)',
                borderColor: 'var(--chegara)',
              }}
            >
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="min-h-[40px] cursor-pointer rounded-lg text-sm font-bold transition-colors"
                style={
                  mode === 'signin'
                    ? {
                        backgroundColor: 'var(--sirt)',
                        color: 'var(--asosiy-matn)',
                        boxShadow: 'var(--soya-karta)',
                      }
                    : { color: 'var(--matn-ikkinchi)' }
                }
              >
                {t('Kirish')}
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className="min-h-[40px] cursor-pointer rounded-lg text-sm font-bold transition-colors"
                style={
                  mode === 'signup'
                    ? {
                        backgroundColor: 'var(--sirt)',
                        color: 'var(--asosiy-matn)',
                        boxShadow: 'var(--soya-karta)',
                      }
                    : { color: 'var(--matn-ikkinchi)' }
                }
              >
                {t("Ro'yxatdan o'tish")}
              </button>
            </div>
          )}

          {/* Google orqali kirish */}
          {(mode === 'signin' || mode === 'signup') && (
            <>
              <button
                type="button"
                disabled={googleLoading || submitting}
                onClick={() => void handleGoogleLogin()}
                className="btn-secondary inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl px-4 text-sm font-semibold"
              >
                {googleLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                )}
                <span>{t('Google orqali kirish')}</span>
              </button>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1" style={{ backgroundColor: 'var(--chegara)' }} />
                <span className="text-xs font-medium" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t('yoki email orqali')}
                </span>
                <div className="h-px flex-1" style={{ backgroundColor: 'var(--chegara)' }} />
              </div>
            </>
          )}

          {/* Xato va muvaffaqiyat xabarlari */}
          {error && (
            <div
              className="flex items-start gap-2.5 rounded-xl border p-3.5 text-sm"
              style={{
                backgroundColor: 'var(--xato-fon)',
                borderColor: 'var(--xato-chegara)',
              }}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--xato)' }} />
              <span style={{ color: 'var(--xato)' }}>{t(error)}</span>
            </div>
          )}

          {infoMessage && (
            <div
              className="flex items-start gap-2.5 rounded-xl border p-3.5 text-sm"
              style={{
                backgroundColor: 'var(--muvaffaqiyat-fon)',
                borderColor: 'var(--muvaffaqiyat-chegara)',
              }}
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0"
                style={{ color: 'var(--muvaffaqiyat)' }}
              />
              <span style={{ color: 'var(--muvaffaqiyat)' }}>{t(infoMessage)}</span>
            </div>
          )}

          {/* Asosiy forma */}
          <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4" noValidate>
            {mode === 'signup' && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="auth-fullname" className="text-sm font-semibold">
                  {t('Ismingiz')}
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                    style={{ color: 'var(--matn-ikkinchi)' }}
                  />
                  <input
                    id="auth-fullname"
                    type="text"
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t('Masalan: Azizbek Karimov')}
                    disabled={submitting}
                    className="input-field !pl-10"
                    required
                  />
                </div>
              </div>
            )}

            {mode !== 'update_password' && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="auth-email" className="text-sm font-semibold">
                  {t('Email manzil')}
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                    style={{ color: 'var(--matn-ikkinchi)' }}
                  />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ism@example.com"
                    disabled={submitting}
                    className="input-field !pl-10"
                    required
                  />
                </div>
              </div>
            )}

            {mode !== 'reset' && (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="auth-password" className="text-sm font-semibold">
                    {mode === 'update_password' ? t('Yangi parol') : t('Parol')}
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => switchMode('reset')}
                      className="cursor-pointer text-xs font-semibold hover:underline"
                      style={{ color: 'var(--asosiy-matn)' }}
                    >
                      {t('Parolni unutdingizmi?')}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                    style={{ color: 'var(--matn-ikkinchi)' }}
                  />
                  <input
                    id="auth-password"
                    type="password"
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('Kamida 6 ta belgi')}
                    disabled={submitting}
                    className="input-field !pl-10"
                    required
                  />
                </div>
              </div>
            )}

            {mode === 'update_password' && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="auth-password-confirm" className="text-sm font-semibold">
                  {t('Yangi parolni tasdiqlang')}
                </label>
                <div className="relative">
                  <KeyRound
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
                    style={{ color: 'var(--matn-ikkinchi)' }}
                  />
                  <input
                    id="auth-password-confirm"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t('Parolni qayta kiriting')}
                    disabled={submitting}
                    className="input-field !pl-10"
                    required
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || googleLoading}
              className="btn-primary mt-1 inline-flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-6 text-base font-semibold"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {mode === 'signin'
                  ? t('Kirish')
                  : mode === 'signup'
                    ? t('Hisob yaratish')
                    : mode === 'reset'
                      ? t('Tiklash havolasini yuborish')
                      : t('Parolni yangilash')}
              </span>
            </button>
          </form>

          {mode === 'reset' && (
            <button
              type="button"
              onClick={() => switchMode('signin')}
              className="cursor-pointer text-center text-sm font-semibold hover:underline"
              style={{ color: 'var(--asosiy-matn)' }}
            >
              {t('Kirish oynasiga qaytish')}
            </button>
          )}
        </section>
      </div>
    </main>
  );
}
