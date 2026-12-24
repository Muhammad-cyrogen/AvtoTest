import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  Edit3,
  History,
  Loader2,
  LogOut,
  Play,
  RefreshCw,
  ShieldCheck,
  Target,
  Trash2,
  TrendingDown,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useScript } from '../context/ScriptContext';
import type { ScriptMode } from '../lib/transliterate';
import {
  fetchAttemptResultById,
  fetchProfileDashboardData,
  updateUserProfile,
  uploadProfileAvatar,
} from '../services/profileService';
import { unsaveQuestion } from '../services/savedService';
import type { AttemptHistoryItem, ProfileDashboardData } from '../types/auth';
import type { QuizConfig, QuizResultData } from '../types/quiz';

type ProfileTab = 'mistakes' | 'saved' | 'history';

interface ProfilePageProps {
  onBack: () => void;
  onStartQuiz: (config: QuizConfig) => void;
  onViewAttemptResult: (result: QuizResultData) => void;
  onResumeAttempt?: (attemptId: string) => void;
  onOpenAdmin: () => void;
  onSignedOut: () => void;
  onDashboardChanged: () => void;
}

function formatDate(iso: string): string {
  try {
    const date = new Date(iso);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const mins = String(date.getMinutes()).padStart(2, '0');
    return `${day}.${month}.${year}, ${hours}:${mins}`;
  } catch {
    return iso;
  }
}

function formatDuration(seconds: number | null): string {
  if (!seconds || seconds <= 0) return '—';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getInitials(name: string, email: string | null): string {
  const source = name.trim() || email || 'U';
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function getAttemptTitle(item: AttemptHistoryItem): string {
  if (item.category_title) return item.category_title;
  switch (item.filter_type) {
    case 'mistakes':
      return 'Xatolar ustida ishlash';
    case 'saved':
      return 'Saqlangan savollar';
    case 'road_signs':
      return "Yo'l belgilari";
    case 'with_images':
      return 'Rasmli savollar';
    default:
      return item.mode === 'exam' ? 'Imtihon simulyatori' : 'Aralash mashq';
  }
}

export function ProfilePage({
  onBack,
  onStartQuiz,
  onViewAttemptResult,
  onResumeAttempt,
  onOpenAdmin,
  onSignedOut,
  onDashboardChanged,
}: ProfilePageProps) {
  const { t, setScript } = useScript();
  const { user, profile, isAdmin, setProfileState, signOut } = useAuth();

  const [activeTab, setActiveTab] = useState<ProfileTab>('history');
  const [data, setData] = useState<ProfileDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(profile?.full_name ?? '');
  const [editLang, setEditLang] = useState<ScriptMode>(profile?.preferred_lang ?? 'uz_lat');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [openingAttemptId, setOpeningAttemptId] = useState<string | null>(null);
  const [removingSavedId, setRemovingSavedId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (profile) {
      setEditName(profile.full_name);
      setEditLang(profile.preferred_lang);
    }
  }, [profile]);

  const loadProfileData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const loaded = await fetchProfileDashboardData(user.id);
      setData(loaded);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Shaxsiy kabinet ma'lumotlarini yuklab bo'lmadi."
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadProfileData();
  }, [loadProfileData]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setProfileError(null);
    setProfileMessage(null);

    if (editName.trim().length < 2) {
      setProfileError("Ism kamida 2 ta harfdan iborat bo'lishi kerak.");
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await updateUserProfile(user.id, {
        full_name: editName,
        preferred_lang: editLang,
      });
      setProfileState(updated);
      setScript(updated.preferred_lang);
      setProfileMessage("Profil ma'lumotlari saqlandi.");
      setEditing(false);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : "Profilni saqlab bo'lmadi.");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;

    setProfileError(null);
    setProfileMessage(null);
    setUploadingAvatar(true);

    try {
      const newUrl = await uploadProfileAvatar(user.id, file);
      if (profile) {
        setProfileState({ ...profile, avatar_url: newUrl });
      }
      setProfileMessage('Profil rasmi yangilandi.');
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : "Rasmni yuklab bo'lmadi.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      onSignedOut();
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : "Chiqishda xato yuz berdi.");
      setSigningOut(false);
    }
  };

  const handleOpenAttempt = async (item: AttemptHistoryItem) => {
    if (openingAttemptId) return;
    if (item.status === 'boshlandi') {
      onResumeAttempt?.(item.id);
      return;
    }
    setOpeningAttemptId(item.id);
    try {
      const res = await fetchAttemptResultById(item.id);
      onViewAttemptResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Urinish tafsilotlarini ochib bo'lmadi.");
    } finally {
      setOpeningAttemptId(null);
    }
  };

  const handleRemoveSaved = async (questionId: string) => {
    if (removingSavedId) return;
    setRemovingSavedId(questionId);
    try {
      await unsaveQuestion(questionId);
      setData((prev) =>
        prev
          ? {
              ...prev,
              stats: {
                ...prev.stats,
                savedQuestionsCount: Math.max(0, prev.stats.savedQuestionsCount - 1),
              },
              savedQuestions: prev.savedQuestions.filter((q) => q.id !== questionId),
            }
          : prev
      );
      onDashboardChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Savolni o'chirib bo'lmadi.");
    } finally {
      setRemovingSavedId(null);
    }
  };

  const displayName = profile?.full_name?.trim() || user?.email?.split('@')[0] || 'Foydalanuvchi';
  const displayEmail = profile?.email ?? user?.email ?? '';

  return (
    <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      {/* Orqaga tugmasi */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="btn-secondary inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('Bosh sahifaga')}
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            className="btn-secondary inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold"
          >
            <ShieldCheck className="h-4 w-4" style={{ color: 'var(--asosiy-matn)' }} />
            {t('Admin paneli')}
          </button>
        )}
      </div>

      {/* Profil kartasi (dizayn-tz.md 5-ekran) */}
      <section className="surface-card flex flex-col gap-5 rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            {/* Avatar + rasm yuklash */}
            <div className="relative shrink-0">
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={displayName}
                  className="h-16 w-16 rounded-2xl border object-cover sm:h-20 sm:w-20"
                  style={{ borderColor: 'var(--chegara)' }}
                />
              ) : (
                <div
                  className="flex h-16 w-16 items-center justify-center rounded-2xl font-[Nunito] text-xl font-extrabold text-white sm:h-20 sm:w-20 sm:text-2xl"
                  style={{ backgroundColor: 'var(--asosiy)' }}
                >
                  {getInitials(displayName, displayEmail)}
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => void handleAvatarChange(e)}
              />
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => fileInputRef.current?.click()}
                title={t('Profil rasmini yuklash')}
                aria-label={t('Profil rasmini yuklash')}
                className="btn-secondary absolute -right-1.5 -bottom-1.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full"
              >
                {uploadingAvatar ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Camera className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-xl font-extrabold sm:text-2xl">{displayName}</h1>
                {isAdmin && (
                  <span
                    className="rounded-full px-2.5 py-0.5 text-xs font-bold"
                    style={{
                      backgroundColor: 'var(--asosiy-yumshoq)',
                      color: 'var(--asosiy-matn)',
                    }}
                  >
                    Admin
                  </span>
                )}
              </div>
              <p className="truncate text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
                {displayEmail}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span
                  className="rounded-full border px-2.5 py-0.5"
                  style={{
                    backgroundColor: 'var(--fon)',
                    borderColor: 'var(--chegara)',
                    color: 'var(--matn-ikkinchi)',
                  }}
                >
                  {t('Alifbo:')}{' '}
                  {profile?.preferred_lang === 'uz_kir' ? 'UZ Kirill' : 'UZ Lotin'}
                </span>
                <span
                  className="rounded-full px-2.5 py-0.5"
                  style={{
                    backgroundColor: 'var(--muvaffaqiyat-fon)',
                    color: 'var(--muvaffaqiyat)',
                  }}
                >
                  {t('Cheksiz testlar faol')}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                setEditing((prev) => !prev);
                setProfileError(null);
                setProfileMessage(null);
              }}
              className="btn-secondary inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold sm:flex-none"
            >
              {editing ? <X className="h-4 w-4" /> : <Edit3 className="h-4 w-4" />}
              {editing ? t('Bekor qilish') : t('Profilni tahrirlash')}
            </button>

            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
              className="btn-secondary inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold sm:flex-none"
              style={{ color: 'var(--xato)' }}
            >
              {signingOut ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
              {t('Chiqish')}
            </button>
          </div>
        </div>

        {/* Profil xabarlari */}
        {profileError && (
          <div
            className="flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm"
            style={{
              backgroundColor: 'var(--xato-fon)',
              borderColor: 'var(--xato-chegara)',
              color: 'var(--xato)',
            }}
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{t(profileError)}</span>
          </div>
        )}

        {profileMessage && (
          <div
            className="flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm"
            style={{
              backgroundColor: 'var(--muvaffaqiyat-fon)',
              borderColor: 'var(--muvaffaqiyat-chegara)',
              color: 'var(--muvaffaqiyat)',
            }}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{t(profileMessage)}</span>
          </div>
        )}

        {/* Profilni tahrirlash formasi */}
        {editing && (
          <form
            onSubmit={(e) => void handleSaveProfile(e)}
            className="grid grid-cols-1 gap-4 rounded-xl border p-4 sm:grid-cols-[1fr_200px_auto] sm:items-end"
            style={{
              backgroundColor: 'var(--fon)',
              borderColor: 'var(--chegara)',
            }}
          >
            <div className="flex flex-col gap-1.5">
              <label htmlFor="profile-name" className="text-xs font-bold uppercase tracking-wide">
                {t('Ism-familiya')}
              </label>
              <input
                id="profile-name"
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                disabled={savingProfile}
                className="input-field"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="profile-lang" className="text-xs font-bold uppercase tracking-wide">
                {t('Tanlangan alifbo')}
              </label>
              <select
                id="profile-lang"
                value={editLang}
                onChange={(e) => setEditLang(e.target.value as ScriptMode)}
                disabled={savingProfile}
                className="input-field cursor-pointer"
              >
                <option value="uz_lat">UZ Lotin</option>
                <option value="uz_kir">UZ Kirill</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="btn-primary inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold"
            >
              {savingProfile && <Loader2 className="h-4 w-4 animate-spin" />}
              {t('Saqlash')}
            </button>
          </form>
        )}
      </section>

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
            onClick={() => void loadProfileData()}
            className="btn-primary inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-semibold"
          >
            <RefreshCw className="h-4 w-4" />
            {t('Qayta urinish')}
          </button>
        </div>
      )}

      {/* Yuklanmoqda skeleti */}
      {loading && !data ? (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="surface-card h-[96px] animate-pulse rounded-2xl"
                style={{ backgroundColor: 'var(--skelet)' }}
              />
            ))}
          </div>
          <div
            className="surface-card h-[180px] animate-pulse rounded-2xl"
            style={{ backgroundColor: 'var(--skelet)' }}
          />
        </div>
      ) : (
        data && (
          <>
            {/* Statistika kartalari */}
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
              <div className="surface-card flex flex-col gap-1 rounded-2xl p-4">
                <span className="text-xs font-semibold" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t('Ishlangan testlar')}
                </span>
                <span className="font-[Nunito] text-2xl font-extrabold tabular-nums sm:text-3xl">
                  {data.stats.completedTests}
                </span>
                <span className="text-xs" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t(`${data.stats.passedTests} tasidan o'tilgan`)}
                </span>
              </div>

              <div className="surface-card flex flex-col gap-1 rounded-2xl p-4">
                <span className="text-xs font-semibold" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t("To'g'ri javoblar")}
                </span>
                <span
                  className="font-[Nunito] text-2xl font-extrabold tabular-nums sm:text-3xl"
                  style={{ color: 'var(--muvaffaqiyat)' }}
                >
                  {data.stats.accuracyPercent}%
                </span>
                <span className="text-xs tabular-nums" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {data.stats.correctAnswers} / {data.stats.totalAnswered} {t('savol')}
                </span>
              </div>

              <div className="surface-card flex flex-col gap-1 rounded-2xl p-4">
                <span className="text-xs font-semibold" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t('Faol xatolar')}
                </span>
                <span
                  className="font-[Nunito] text-2xl font-extrabold tabular-nums sm:text-3xl"
                  style={{
                    color: data.stats.activeMistakesCount > 0 ? 'var(--xato)' : 'var(--muvaffaqiyat)',
                  }}
                >
                  {data.stats.activeMistakesCount}
                </span>
                <span className="text-xs" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t('Qayta ishlash uchun')}
                </span>
              </div>

              <div className="surface-card flex flex-col gap-1 rounded-2xl p-4">
                <span className="text-xs font-semibold" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t('Saqlanganlar')}
                </span>
                <span
                  className="font-[Nunito] text-2xl font-extrabold tabular-nums sm:text-3xl"
                  style={{ color: 'var(--urgu)' }}
                >
                  {data.stats.savedQuestionsCount}
                </span>
                <span className="text-xs" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t('Belgilangan savollar')}
                </span>
              </div>
            </section>

            {/* Eng ko'p xato qilingan mavzular */}
            <section className="surface-card flex flex-col gap-4 rounded-2xl p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <TrendingDown className="h-5 w-5" style={{ color: 'var(--xato)' }} />
                <h2 className="text-lg font-extrabold">{t("Eng ko'p xato qilingan mavzular")}</h2>
              </div>

              {data.weakTopics.length === 0 ? (
                <p className="text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t(
                    "Hali xato qilingan mavzular qayd etilmagan. Test yechganingiz sari zaif mavzularingiz shu yerda ko'rinadi."
                  )}
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {data.weakTopics.map((topic) => (
                    <div
                      key={topic.topicTitle}
                      className="flex flex-col justify-between gap-2.5 rounded-xl border p-3.5 sm:flex-row sm:items-center"
                      style={{
                        backgroundColor: 'var(--fon)',
                        borderColor: 'var(--chegara)',
                      }}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-bold">{t(topic.topicTitle)}</span>
                          <span
                            className="text-xs font-bold tabular-nums"
                            style={{ color: 'var(--xato)' }}
                          >
                            {t(`${topic.wrongCount} ta xato (${topic.errorRate}%)`)}
                          </span>
                        </div>
                        <div
                          className="mt-2 h-2 w-full overflow-hidden rounded-full"
                          style={{ backgroundColor: 'var(--skelet)' }}
                        >
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(100, Math.max(8, topic.errorRate))}%`,
                              backgroundColor: 'var(--xato)',
                            }}
                          />
                        </div>
                      </div>

                      {topic.categoryId && (
                        <button
                          type="button"
                          onClick={() =>
                            onStartQuiz({
                              filterType: 'category',
                              mode: 'learning',
                              title: topic.topicTitle,
                              categoryId: topic.categoryId,
                            })
                          }
                          className="btn-secondary inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl px-3.5 text-xs font-semibold"
                        >
                          <span>{t('Mashq qilish')}</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 3 ta tab: Tarix / Xatolarim / Saqlanganlar */}
            <section className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    {
                      id: 'history' as const,
                      label: `Tarix (${data.history.length})`,
                      icon: History,
                    },
                    {
                      id: 'mistakes' as const,
                      label: `Xatolarim (${data.mistakeQuestions.length})`,
                      icon: AlertTriangle,
                    },
                    {
                      id: 'saved' as const,
                      label: `Saqlanganlar (${data.savedQuestions.length})`,
                      icon: Bookmark,
                    },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors"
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
                      <Icon className="h-4 w-4" />
                      <span>{t(tab.label)}</span>
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: Tarix */}
              {activeTab === 'history' && (
                <>
                  {data.history.length === 0 ? (
                    <div className="surface-card flex flex-col items-center gap-3 rounded-2xl p-8 text-center">
                      <History className="h-8 w-8" style={{ color: 'var(--matn-ikkinchi)' }} />
                      <h3 className="text-lg font-bold">{t("Hali testlar tarixi bo'sh")}</h3>
                      <p className="max-w-[44ch] text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
                        {t(
                          "Birinchi o'rganish testi yoki imtihonni yakunlang — barcha natijalaringiz shu yerda saqlanadi."
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onStartQuiz({
                            filterType: 'mixed',
                            mode: 'exam',
                            title: 'Rasmiy imtihon simulyatori',
                          })
                        }
                        className="btn-primary mt-1 inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl px-6 text-sm font-semibold"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        {t('Testni boshlash')}
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2.5">
                      {data.history.map((item) => {
                        const pct =
                          item.total_questions > 0
                            ? Math.round((item.correct_count / item.total_questions) * 100)
                            : 0;
                        const isInProgress = item.status === 'boshlandi';
                        const isIncomplete = item.status === 'tugallanmagan';
                        const isOpening = openingAttemptId === item.id;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            disabled={isOpening}
                            onClick={() => void handleOpenAttempt(item)}
                            className="surface-card flex w-full cursor-pointer flex-col justify-between gap-3 rounded-2xl p-4 text-left transition-all hover:border-[var(--asosiy)] sm:flex-row sm:items-center sm:p-5"
                          >
                            <div className="flex flex-col gap-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-base font-bold">
                                  {t(getAttemptTitle(item))}
                                </span>
                                <span
                                  className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                                  style={{
                                    backgroundColor: 'var(--fon)',
                                    color: 'var(--matn-ikkinchi)',
                                    border: '1px solid var(--chegara)',
                                  }}
                                >
                                  {item.mode === 'learning' ? t("O'rganish") : t('Imtihon')}
                                </span>
                              </div>
                              <div
                                className="flex flex-wrap items-center gap-3 text-xs"
                                style={{ color: 'var(--matn-ikkinchi)' }}
                              >
                                <span>{formatDate(item.created_at)}</span>
                                <span className="inline-flex items-center gap-1 tabular-nums">
                                  <Clock className="h-3.5 w-3.5" />
                                  {formatDuration(item.duration_seconds)}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-3 sm:justify-end">
                              <div className="text-right">
                                <div className="font-[Nunito] text-base font-extrabold tabular-nums">
                                  {isInProgress || isIncomplete
                                    ? `${item.total_questions} ${t('savol')}`
                                    : `${item.correct_count} / ${item.total_questions} (${pct}%)`}
                                </div>
                              </div>

                              <span
                                className="rounded-full px-3 py-1 text-xs font-bold"
                                style={
                                  isInProgress
                                    ? {
                                        backgroundColor: 'var(--asosiy-yumshoq)',
                                        color: 'var(--asosiy-matn)',
                                      }
                                    : isIncomplete
                                      ? {
                                          backgroundColor: 'var(--urgu-fon)',
                                          color: 'var(--urgu)',
                                        }
                                      : item.passed
                                        ? {
                                            backgroundColor: 'var(--muvaffaqiyat-fon)',
                                            color: 'var(--muvaffaqiyat)',
                                          }
                                        : {
                                            backgroundColor: 'var(--xato-fon)',
                                            color: 'var(--xato)',
                                          }
                                }
                              >
                                {isInProgress
                                  ? t('Davom ettirish')
                                  : isIncomplete
                                    ? t('Tugallanmagan')
                                    : item.passed
                                      ? t("O'tdi")
                                      : t('Yiqildi')}
                              </span>

                              {isOpening ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <ChevronRight
                                  className="h-4 w-4 shrink-0"
                                  style={{ color: 'var(--matn-ikkinchi)' }}
                                />
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {/* TAB 2: Xatolarim */}
              {activeTab === 'mistakes' && (
                <>
                  {data.mistakeQuestions.length === 0 ? (
                    <div className="surface-card flex flex-col items-center gap-3 rounded-2xl p-8 text-center">
                      <CheckCircle2
                        className="h-8 w-8"
                        style={{ color: 'var(--muvaffaqiyat)' }}
                      />
                      <h3 className="text-lg font-bold">
                        {t("Hali xato qilingan savollar yo'q — ajoyib natija!")}
                      </h3>
                      <p className="max-w-[44ch] text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
                        {t(
                          "Yangi testlar yeching — noto'g'ri javob bergan savollaringiz qayta ishlash uchun shu yerda yig'iladi."
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onStartQuiz({
                            filterType: 'mixed',
                            mode: 'learning',
                            title: 'Aralash / tasodifiy test',
                          })
                        }
                        className="btn-primary mt-1 inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl px-6 text-sm font-semibold"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        {t('Testni boshlash')}
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <div className="surface-card flex flex-col items-start justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:p-5">
                        <div>
                          <h3 className="text-base font-bold">
                            {t(`${data.mistakeQuestions.length} ta xato savol kutmoqda`)}
                          </h3>
                          <p className="text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
                            {t(
                              "Har bir xato savolni o'rganish rejimida qayta to'g'ri yechsangiz, u bu ro'yxatdan chiqadi."
                            )}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onStartQuiz({
                              filterType: 'mistakes',
                              mode: 'learning',
                              title: 'Xatolar ustida ishlash',
                              questionIds: data.mistakeQuestions.map((q) => q.id),
                            })
                          }
                          className="btn-primary inline-flex min-h-[46px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold sm:w-auto"
                        >
                          <Target className="h-4 w-4" />
                          {t('Xatolar ustida ishlash')}
                        </button>
                      </div>

                      {data.mistakeQuestions.map((q, idx) => (
                        <article
                          key={q.id}
                          className="surface-card flex flex-col gap-2 rounded-2xl p-4 sm:p-5"
                        >
                          <span
                            className="text-xs font-bold uppercase tracking-wide"
                            style={{ color: 'var(--xato)' }}
                          >
                            {t(`${idx + 1}-savol · ${q.topic_title}`)}
                          </span>
                          <p className="text-sm font-semibold sm:text-base">
                            {t(q.question_text)}
                          </p>
                        </article>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* TAB 3: Saqlanganlar */}
              {activeTab === 'saved' && (
                <>
                  {data.savedQuestions.length === 0 ? (
                    <div className="surface-card flex flex-col items-center gap-3 rounded-2xl p-8 text-center">
                      <Bookmark className="h-8 w-8" style={{ color: 'var(--matn-ikkinchi)' }} />
                      <h3 className="text-lg font-bold">{t("Hali saqlangan savollar yo'q")}</h3>
                      <p className="max-w-[44ch] text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
                        {t(
                          'Test yechish vaqtida qiyin savollarni "Saqlash" tugmasi bilan belgilang — ular shu yerda turadi.'
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onStartQuiz({
                            filterType: 'mixed',
                            mode: 'learning',
                            title: 'Aralash / tasodifiy test',
                          })
                        }
                        className="btn-primary mt-1 inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl px-6 text-sm font-semibold"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        {t('Testni boshlash')}
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <div className="surface-card flex flex-col items-start justify-between gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:p-5">
                        <div>
                          <h3 className="text-base font-bold">
                            {t(`${data.savedQuestions.length} ta saqlangan savol`)}
                          </h3>
                          <p className="text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
                            {t("Belgilab qo'ygan savollaringiz bo'yicha alohida mashq qiling.")}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onStartQuiz({
                              filterType: 'saved',
                              mode: 'learning',
                              title: 'Saqlangan savollar',
                              questionIds: data.savedQuestions.map((q) => q.id),
                            })
                          }
                          className="btn-primary inline-flex min-h-[46px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold sm:w-auto"
                        >
                          <Play className="h-4 w-4 fill-current" />
                          {t('Saqlanganlardan test')}
                        </button>
                      </div>

                      {data.savedQuestions.map((q, idx) => (
                        <article
                          key={q.id}
                          className="surface-card flex items-start justify-between gap-3 rounded-2xl p-4 sm:p-5"
                        >
                          <div className="flex flex-col gap-1.5">
                            <span
                              className="text-xs font-bold uppercase tracking-wide"
                              style={{ color: 'var(--urgu)' }}
                            >
                              {t(`${idx + 1}-savol · ${q.topic_title}`)}
                            </span>
                            <p className="text-sm font-semibold sm:text-base">
                              {t(q.question_text)}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={removingSavedId === q.id}
                            onClick={() => void handleRemoveSaved(q.id)}
                            title={t("Saqlanganlardan olib tashlash")}
                            aria-label={t("Saqlanganlardan olib tashlash")}
                            className="btn-secondary flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl"
                            style={{ color: 'var(--xato)' }}
                          >
                            {removingSavedId === q.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </button>
                        </article>
                      ))}
                    </div>
                  )}
                </>
              )}
            </section>
          </>
        )
      )}
    </main>
  );
}
