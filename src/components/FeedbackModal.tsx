import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Loader2, MessageSquareHeart, Send, X } from 'lucide-react';
import { useScript } from '../context/ScriptContext';
import { submitFeedback } from '../services/feedbackService';

interface FeedbackModalProps {
  page?: string;
  onClose: () => void;
}

export function FeedbackModal({ page, onClose }: FeedbackModalProps) {
  const { t } = useScript();
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, submitting]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    if (message.trim().length < 5) {
      setError('Iltimos, kamida 5 ta belgidan iborat fikr yozing.');
      return;
    }

    setSubmitting(true);
    try {
      await submitFeedback({ message, contact, page });
      setSubmitted(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Fikrni yuborib bo'lmadi. Internetni tekshirib qayta urinib ko'ring."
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
      aria-labelledby="feedback-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="surface-card flex w-full max-w-[500px] flex-col gap-4 rounded-2xl p-5 text-left sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'var(--asosiy-yumshoq)', color: 'var(--asosiy-matn)' }}
            >
              <MessageSquareHeart className="h-5 w-5" />
            </span>
            <div>
              <h2 id="feedback-modal-title" className="text-lg font-extrabold">
                {t('Fikr va taklif yuborish')}
              </h2>
              <p className="text-xs font-medium" style={{ color: 'var(--matn-ikkinchi)' }}>
                {t("Platformani birga yaxshilaymiz — har bir fikr o'qiladi.")}
              </p>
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
              style={{ backgroundColor: 'var(--muvaffaqiyat-fon)', color: 'var(--muvaffaqiyat)' }}
            >
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <h3 className="text-base font-bold">{t('Fikringiz yuborildi — rahmat!')}</h3>
            <p className="max-w-[38ch] text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
              {t("Taklifingizni ko'rib chiqamiz va keyingi yangilanishlarda hisobga olamiz.")}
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
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="feedback-message"
                className="text-xs font-bold tracking-wide uppercase"
                style={{ color: 'var(--matn-ikkinchi)' }}
              >
                {t('Fikringiz')}
              </label>
              <textarea
                id="feedback-message"
                rows={4}
                maxLength={1000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                disabled={submitting}
                placeholder={t("Nima yoqdi, nima qiyin bo'ldi yoki nimani qo'shishni xohlaysiz?")}
                className="input-field min-h-[110px] resize-y py-2.5"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="feedback-contact"
                className="text-xs font-bold tracking-wide uppercase"
                style={{ color: 'var(--matn-ikkinchi)' }}
              >
                {t("Aloqa uchun (ixtiyoriy)")}
              </label>
              <input
                id="feedback-contact"
                type="text"
                maxLength={120}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                disabled={submitting}
                placeholder={t('Telegram @username yoki email')}
                className="input-field"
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
                    {t('Yuborish')}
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
