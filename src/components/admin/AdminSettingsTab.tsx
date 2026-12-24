import { AlertCircle, CheckCircle2, Info, Loader2, Save } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useScript } from '../../context/ScriptContext';
import type { ExamSettings } from '../../types/quiz';

interface AdminSettingsTabProps {
  settings: ExamSettings;
  totalQuestions: number;
  onSaveSettings: (next: ExamSettings) => Promise<void>;
}

export function AdminSettingsTab({
  settings,
  totalQuestions,
  onSaveSettings,
}: AdminSettingsTabProps) {
  const { t } = useScript();
  const [questionCount, setQuestionCount] = useState(settings.question_count);
  const [timeLimitMinutes, setTimeLimitMinutes] = useState(settings.time_limit_minutes);
  const [passThreshold, setPassThreshold] = useState(settings.pass_threshold);
  const [guestQuestionLimit, setGuestQuestionLimit] = useState(settings.guest_question_limit);
  const [guestExamLimit, setGuestExamLimit] = useState(settings.guest_exam_limit);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    setQuestionCount(settings.question_count);
    setTimeLimitMinutes(settings.time_limit_minutes);
    setPassThreshold(settings.pass_threshold);
    setGuestQuestionLimit(settings.guest_question_limit);
    setGuestExamLimit(settings.guest_exam_limit);
  }, [settings]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedBanner(false);

    if (questionCount < 1 || questionCount > 100) {
      setError("Savollar soni 1 dan 100 gacha bo'lishi kerak.");
      return;
    }
    if (timeLimitMinutes < 1 || timeLimitMinutes > 180) {
      setError("Vaqt limiti 1 dan 180 daqiqagacha bo'lishi kerak.");
      return;
    }
    if (passThreshold < 1 || passThreshold > questionCount) {
      setError("O'tish chegarasi 1 dan savollar sonigacha bo'lishi kerak.");
      return;
    }
    if (guestQuestionLimit < 1 || guestQuestionLimit > 100) {
      setError("Mehmon savollar limiti 1 dan 100 gacha bo'lishi kerak.");
      return;
    }
    if (guestExamLimit < 0 || guestExamLimit > 20) {
      setError("Mehmon sinov imtihonlari limiti 0 dan 20 gacha bo'lishi kerak.");
      return;
    }

    setSaving(true);
    try {
      await onSaveSettings({
        question_count: questionCount,
        time_limit_minutes: timeLimitMinutes,
        pass_threshold: passThreshold,
        guest_question_limit: guestQuestionLimit,
        guest_exam_limit: guestExamLimit,
      });
      setSavedBanner(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sozlamalarni saqlab bo'lmadi.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="surface-card flex flex-col gap-5 rounded-2xl p-5 sm:p-6"
    >
      <div>
        <h2 className="text-lg font-extrabold">{t('Rasmiy imtihon sozlamalari')}</h2>
        <p className="mt-1 text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
          {t(
            "Bu yerdagi qiymatlar saqlanishi bilan barcha foydalanuvchilar uchun «Rasmiy imtihon simulyatori» yangi qoida bilan ishlaydi."
          )}
        </p>
      </div>

      {error && (
        <div
          className="flex items-start gap-2.5 rounded-xl border p-3.5 text-sm"
          style={{
            backgroundColor: 'var(--xato-fon)',
            borderColor: 'var(--xato-chegara)',
            color: 'var(--xato)',
          }}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{t(error)}</span>
        </div>
      )}

      {savedBanner && (
        <div
          className="flex items-center gap-2.5 rounded-xl border p-3.5 text-sm font-semibold"
          style={{
            backgroundColor: 'var(--muvaffaqiyat-fon)',
            borderColor: 'var(--muvaffaqiyat-chegara)',
            color: 'var(--muvaffaqiyat)',
          }}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{t('Imtihon sozlamalari saqlandi va simulyatorga qo‘llandi.')}</span>
        </div>
      )}

      {questionCount > totalQuestions && (
        <div
          className="flex items-start gap-2.5 rounded-xl border p-3.5 text-xs"
          style={{
            backgroundColor: 'var(--urgu-fon)',
            borderColor: 'var(--urgu-chegara)',
          }}
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--urgu)' }} />
          <span>
            {t(
              `Bazada hozir ${totalQuestions} ta savol bor. Agar savollar sonini ${questionCount} qilib belgilasangiz, simulyator mavjud savollar soni bilan proportsional o'tish chegarasida ishlaydi.`
            )}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          <span>{t('Rasmiy imtihon savollari soni')}</span>
          <input
            type="number"
            min={1}
            max={100}
            required
            value={questionCount}
            onChange={(e) => setQuestionCount(Number(e.target.value))}
            className="input-field"
          />
          <span className="text-xs font-normal" style={{ color: 'var(--matn-ikkinchi)' }}>
            {t('Standart: 20 ta savol')}
          </span>
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          <span>{t('Vaqt limiti (daqiqa)')}</span>
          <input
            type="number"
            min={1}
            max={180}
            required
            value={timeLimitMinutes}
            onChange={(e) => setTimeLimitMinutes(Number(e.target.value))}
            className="input-field"
          />
          <span className="text-xs font-normal" style={{ color: 'var(--matn-ikkinchi)' }}>
            {t('Standart: 25 daqiqa')}
          </span>
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          <span>{t("O'tish chegarasi (to'g'ri javoblar)")}</span>
          <input
            type="number"
            min={1}
            max={questionCount}
            required
            value={passThreshold}
            onChange={(e) => setPassThreshold(Number(e.target.value))}
            className="input-field"
          />
          <span className="text-xs font-normal" style={{ color: 'var(--matn-ikkinchi)' }}>
            {t(`Standart: 18 / 20 (${Math.round((passThreshold / Math.max(1, questionCount)) * 100)}%)`)}
          </span>
        </label>
      </div>

      <div
        className="border-t pt-5"
        style={{ borderColor: 'var(--chegara)' }}
      >
        <h3 className="text-sm font-extrabold">{t('Mehmon foydalanuvchi cheklovlari')}</h3>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            <span>{t('Mehmon uchun savollar limiti')}</span>
            <input
              type="number"
              min={1}
              max={100}
              required
              value={guestQuestionLimit}
              onChange={(e) => setGuestQuestionLimit(Number(e.target.value))}
              className="input-field"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            <span>{t('Mehmon uchun sinov imtihonlari limiti')}</span>
            <input
              type="number"
              min={0}
              max={20}
              required
              value={guestExamLimit}
              onChange={(e) => setGuestExamLimit(Number(e.target.value))}
              className="input-field"
            />
          </label>
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button
          type="submit"
          disabled={saving}
          className="btn-primary inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl px-6 text-sm font-semibold"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          <span>{t(saving ? 'Saqlanmoqda...' : 'Sozlamalarni saqlash')}</span>
        </button>
      </div>
    </form>
  );
}
