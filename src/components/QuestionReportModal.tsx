import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Flag, Loader2, Send, X } from 'lucide-react';
import { useScript } from '../context/ScriptContext';
import { submitQuestionReport } from '../services/reportService';

interface QuestionReportModalProps {
  questionId: string;
  questionLabel?: string;
  onClose: () => void;
}

const QUICK_REASONS = [
  "Savol matnida imlo yoki ma'no xatosi bor",
  "To'g'ri javob noto'g'ri belgilangan",
  'YHQ qoida izohi tushunarsiz yoki eskirgan',
  "Savol rasmi matnga mos emas",
  'Javob variantlari takrorlangan yoki noaniq',
];

export function QuestionReportModal({
  questionId,
  questionLabel,
  onClose,
}: QuestionReportModalProps) {
  const { t } = useScript();
  const [selectedChip, setSelectedChip] = useState<string>(QUICK_REASONS[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, submitting]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    const extra = details.trim();
    const combinedReason = extra ? `${selectedChip}: ${extra}` : selectedChip;

    if (combinedReason.trim().length < 5) {
      setError('Iltimos, xato sababini tanlang yoki qisqa izoh yozing.');
      return;
    }

    setSubmitting(true);
    try {
      await submitQuestionReport({
        questionId,
        reason: combinedReason,
      });
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Shikoyatni yuborib bo'lmadi. Internetni tekshirib qayta urinib ko'ring."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(17, 22, 31, 0.6)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="surface-card flex w-full max-w-[500px] flex-col gap-4 rounded-2xl p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{
                backgroundColor: 'var(--urgu-fon)',
                color: 'var(--urgu)',
              }}
            >
              <Flag className="h-5 w-5" />
            </span>
            <div>
              <h2 id="report-modal-title" className="text-lg font-extrabold">
                {t('Xato haqida xabar berish')}
              </h2>
              {questionLabel && (
                <p className="text-xs font-medium" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t(questionLabel)}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label={t('Yopish')}
            className="btn-secondary flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submitted ? (
          <div className="flex flex-col items-center gap-3 py-4 text-center">
            <span
              className="flex h-12 w-12 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: 'var(--muvaffaqiyat-fon)',
                color: 'var(--muvaffaqiyat)',
              }}
            >
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <h3 className="text-base font-bold">{t('Xabaringiz yuborildi — rahmat!')}</h3>
            <p className="max-w-[38ch] text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
              {t(
                "Admin jamoamiz ushbu savolni tekshirib, kerak bo'lsa tez orada tuzatadi."
              )}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="btn-primary mt-1 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl px-6 text-sm font-semibold"
            >
              {t('Tushunarli')}
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-bold tracking-wide uppercase" style={{ color: 'var(--matn-ikkinchi)' }}>
                {t('Muammo turini tanlang')}
              </span>
              <div className="flex flex-wrap gap-2">
                {QUICK_REASONS.map((reason) => {
                  const active = selectedChip === reason;
                  return (
                    <button
                      key={reason}
                      type="button"
                      disabled={submitting}
                      onClick={() => setSelectedChip(reason)}
                      className="cursor-pointer rounded-full border px-3 py-1.5 text-left text-xs font-semibold transition-colors"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--asosiy-yumshoq)',
                              borderColor: 'var(--asosiy)',
                              color: 'var(--asosiy-matn)',
                            }
                          : {
                              backgroundColor: 'var(--fon)',
                              borderColor: 'var(--chegara)',
                              color: 'var(--matn)',
                            }
                      }
                    >
                      {t(reason)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="report-details"
                className="text-xs font-bold tracking-wide uppercase"
                style={{ color: 'var(--matn-ikkinchi)' }}
              >
                {t("Qo'shimcha izoh (ixtiyoriy)")}
              </label>
              <textarea
                id="report-details"
                rows={3}
                maxLength={400}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                disabled={submitting}
                placeholder={t("Masalan: YHQ 12-bandiga ko'ra tezlik 60 km/soat bo'lishi kerak...")}
                className="input-field min-h-[88px] resize-y py-2.5"
              />
            </div>

            {error && (
              <div
                className="flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-sm"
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

            <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="btn-secondary inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl px-4 text-sm font-semibold"
              >
                {t('Bekor qilish')}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t('Yuborilmoqda...')}
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    {t('Xabar yuborish')}
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
