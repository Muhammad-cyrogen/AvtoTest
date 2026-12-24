import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useScript } from '../../context/ScriptContext';
import { resolveQuestionImageUrl, uploadQuestionImage } from '../../services/storageService';
import type {
  AdminCategory,
  AdminQuestion,
  AdminQuestionInput,
  AdminQuestionOption,
} from '../../types/admin';

interface AdminQuestionFormModalProps {
  open: boolean;
  question: AdminQuestion | null;
  categories: AdminCategory[];
  reportContext?: {
    reportId: string;
    reason: string;
  } | null;
  onClose: () => void;
  onSave: (input: AdminQuestionInput, resolveReportId?: string) => Promise<void>;
}

const OPTION_LABELS: ('A' | 'B' | 'C' | 'D')[] = ['A', 'B', 'C', 'D'];

function buildInitialOptions(question: AdminQuestion | null): AdminQuestionOption[] {
  return OPTION_LABELS.map((label, idx) => {
    const existing = question?.options.find((o) => o.option_label === label);
    return {
      option_label: label,
      option_text: existing?.option_text ?? '',
      option_text_ru: existing?.option_text_ru ?? '',
      is_correct: existing ? existing.is_correct : idx === 0 && !question,
    };
  });
}

export function AdminQuestionFormModal({
  open,
  question,
  categories,
  reportContext,
  onClose,
  onSave,
}: AdminQuestionFormModalProps) {
  const { t } = useScript();

  const [categoryId, setCategoryId] = useState<string>('');
  const [topicTitle, setTopicTitle] = useState('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [isRoadSign, setIsRoadSign] = useState(false);
  const [questionText, setQuestionText] = useState('');
  const [questionTextRu, setQuestionTextRu] = useState('');
  const [explanationText, setExplanationText] = useState('');
  const [explanationTextRu, setExplanationTextRu] = useState('');
  const [ruleReference, setRuleReference] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [options, setOptions] = useState<AdminQuestionOption[]>(() => buildInitialOptions(null));
  const [showRuSection, setShowRuSection] = useState(false);
  const [alsoResolveReport, setAlsoResolveReport] = useState(true);

  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setCategoryId(question?.category_id ?? categories[0]?.id ?? '');
    setTopicTitle(question?.topic_title ?? categories[0]?.title ?? '');
    setDifficulty(question?.difficulty ?? 'medium');
    setIsRoadSign(question?.is_road_sign ?? false);
    setQuestionText(question?.question_text ?? '');
    setQuestionTextRu(question?.question_text_ru ?? '');
    setExplanationText(question?.explanation_text ?? '');
    setExplanationTextRu(question?.explanation_text_ru ?? '');
    setRuleReference(question?.rule_reference ?? "O'zbekiston YHQ");
    setImageUrl(question?.image_url ?? '');
    setOptions(buildInitialOptions(question));
    setShowRuSection(
      Boolean(
        question?.question_text_ru ||
          question?.explanation_text_ru ||
          question?.options.some((o) => Boolean(o.option_text_ru))
      )
    );
    setAlsoResolveReport(Boolean(reportContext));
    setError(null);
  }, [open, question, categories, reportContext]);

  if (!open) return null;

  const previewImageUrl = resolveQuestionImageUrl(imageUrl);

  const handleCategoryChange = (nextCategoryId: string) => {
    setCategoryId(nextCategoryId);
    const matched = categories.find((c) => c.id === nextCategoryId);
    if (matched) {
      setTopicTitle(matched.title);
      if (matched.kind === 'road_sign') {
        setIsRoadSign(true);
      }
    }
  };

  const handleOptionChange = (
    label: 'A' | 'B' | 'C' | 'D',
    field: 'option_text' | 'option_text_ru',
    value: string
  ) => {
    setOptions((prev) =>
      prev.map((opt) => (opt.option_label === label ? { ...opt, [field]: value } : opt))
    );
  };

  const handleSelectCorrect = (label: 'A' | 'B' | 'C' | 'D') => {
    setOptions((prev) =>
      prev.map((opt) => ({
        ...opt,
        is_correct: opt.option_label === label,
      }))
    );
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingImage(true);
    setError(null);
    try {
      const uploaded = await uploadQuestionImage(file);
      setImageUrl(uploaded.path);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rasmni yuklab bo'lmadi.");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanQuestion = questionText.trim();
    const cleanExplanation = explanationText.trim();
    if (cleanQuestion.length < 5) {
      setError("Savol matni (UZ lotin) kamida 5 ta belgidan iborat bo'lishi kerak.");
      return;
    }
    if (cleanExplanation.length < 5) {
      setError("YHQ qoida izohi kamida 5 ta belgidan iborat bo'lishi kerak.");
      return;
    }

    const filledOptions = options.filter((o) => o.option_text.trim().length > 0);
    if (filledOptions.length < 2) {
      setError("Kamida 2 ta javob variantini kiriting.");
      return;
    }

    const correctFilled = filledOptions.filter((o) => o.is_correct);
    if (correctFilled.length !== 1) {
      setError("To'g'ri javob sifatida matni to'ldirilgan aynan bitta variantni belgilang.");
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          id: question?.id ?? null,
          category_id: categoryId || null,
          topic_title: topicTitle.trim(),
          question_text: cleanQuestion,
          question_text_ru: questionTextRu.trim() || null,
          explanation_text: cleanExplanation,
          explanation_text_ru: explanationTextRu.trim() || null,
          rule_reference: ruleReference.trim() || "O'zbekiston YHQ",
          image_url: imageUrl.trim() || null,
          is_road_sign: isRoadSign,
          difficulty,
          options: filledOptions.map((o) => ({
            option_label: o.option_label,
            option_text: o.option_text.trim(),
            option_text_ru: o.option_text_ru?.trim() || null,
            is_correct: o.is_correct,
          })),
        },
        reportContext && alsoResolveReport ? reportContext.reportId : undefined
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Savolni saqlab bo'lmadi.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={t(question ? 'Savolni tahrirlash' : "Yangi savol qo'shish")}
    >
      <div
        className="surface-card flex max-h-[92vh] w-full max-w-[760px] flex-col overflow-hidden rounded-2xl"
      >
        <div
          className="flex items-center justify-between gap-3 border-b px-5 py-4"
          style={{ borderColor: 'var(--chegara)' }}
        >
          <div>
            <h2 className="text-lg font-extrabold">
              {t(question ? `Savol #${question.order_index} ni tahrirlash` : "Yangi savol qo'shish")}
            </h2>
            <p className="text-xs" style={{ color: 'var(--matn-ikkinchi)' }}>
              {t("UZ lotin matni avtomatik UZ kirillga o'giriladi. RU tarjima ixtiyoriy.")}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label={t('Yopish')}
            className="btn-secondary flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-5 overflow-y-auto p-5">
          {reportContext && (
            <div
              className="rounded-xl border p-3.5 text-sm"
              style={{
                backgroundColor: 'var(--urgu-fon)',
                borderColor: 'var(--urgu-chegara)',
              }}
            >
              <div className="font-bold" style={{ color: 'var(--urgu)' }}>
                {t('Foydalanuvchi shikoyati matni:')}
              </div>
              <p className="mt-1 leading-relaxed">{reportContext.reason}</p>
            </div>
          )}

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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              <span>{t('Kategoriya')}</span>
              <select
                value={categoryId}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="input-field"
              >
                <option value="">{t("Kategoriyasiz")}</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.title} ({cat.kind === 'road_sign' ? "Yo'l belgisi" : 'Mavzu'})
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              <span>{t('Qiyinlik darajasi')}</span>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                className="input-field"
              >
                <option value="easy">{t('Oson (easy)')}</option>
                <option value="medium">{t("O'rtacha (medium)")}</option>
                <option value="hard">{t('Qiyin (hard)')}</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              <span>{t('Mavzu sarlavhasi')}</span>
              <input
                type="text"
                value={topicTitle}
                onChange={(e) => setTopicTitle(e.target.value)}
                placeholder="Masalan: Chorrahalardan o'tish qoidalari"
                className="input-field"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              <span>{t('YHQ qoida manbasi')}</span>
              <input
                type="text"
                value={ruleReference}
                onChange={(e) => setRuleReference(e.target.value)}
                placeholder="Masalan: O'zbekiston YHQ, 13-bob"
                className="input-field"
              />
            </label>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold">
            <input
              type="checkbox"
              checked={isRoadSign}
              onChange={(e) => setIsRoadSign(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--asosiy)]"
            />
            <span>{t("Bu savol «Yo'l belgilari» bo'limiga tegishli")}</span>
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            <span>{t('Savol matni (UZ lotin) *')}</span>
            <textarea
              rows={3}
              required
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="Savol matnini UZ lotin alifbosida yozing..."
              className="input-field py-2.5 leading-relaxed"
            />
          </label>

          {/* Rasm yuklash (Supabase Storage) */}
          <div
            className="flex flex-col gap-3 rounded-xl border p-4"
            style={{ borderColor: 'var(--chegara)', backgroundColor: 'var(--fon)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold">
                {t('Savol rasmi (ixtiyoriy, Supabase Storage)')}
              </span>
              <div className="flex items-center gap-2">
                <label className="btn-secondary inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-semibold">
                  {uploadingImage ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ImagePlus className="h-4 w-4" />
                  )}
                  <span>{t(uploadingImage ? 'Yuklanmoqda...' : 'Rasm yuklash')}</span>
                  <input
                    type="file"
                    accept="image/svg+xml,image/png,image/jpeg,image/webp"
                    onChange={handleImageUpload}
                    disabled={uploadingImage}
                    className="hidden"
                  />
                </label>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="btn-secondary inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-xl px-2.5 text-xs font-semibold"
                    style={{ color: 'var(--xato)' }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t("Olib tashlash")}
                  </button>
                )}
              </div>
            </div>

            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Storage fayl nomi (masalan: sign-stop-2-5.svg) yoki https://... havola"
              className="input-field text-sm"
            />

            {previewImageUrl && (
              <div
                className="flex items-center justify-center rounded-xl border p-3"
                style={{ borderColor: 'var(--chegara)', backgroundColor: 'var(--sirt)' }}
              >
                <img
                  src={previewImageUrl}
                  alt={t('Savol rasmi')}
                  className="max-h-40 w-auto rounded-lg object-contain"
                />
              </div>
            )}
          </div>

          {/* Javob variantlari */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold">{t("Javob variantlari (to'g'ri javobni belgilang) *")}</span>
              <span className="text-xs" style={{ color: 'var(--matn-ikkinchi)' }}>
                {t('A, B, C majburiy yoki 2–4 variant')}
              </span>
            </div>

            {options.map((opt) => (
              <div
                key={opt.option_label}
                className="flex items-center gap-2.5 rounded-xl border p-2.5"
                style={{
                  borderColor: opt.is_correct ? 'var(--muvaffaqiyat-chegara)' : 'var(--chegara)',
                  backgroundColor: opt.is_correct ? 'var(--muvaffaqiyat-fon)' : 'var(--sirt)',
                }}
              >
                <button
                  type="button"
                  onClick={() => handleSelectCorrect(opt.option_label)}
                  title={t("To'g'ri javob sifatida belgilash")}
                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border text-sm font-extrabold transition-colors"
                  style={
                    opt.is_correct
                      ? {
                          backgroundColor: 'var(--muvaffaqiyat)',
                          borderColor: 'var(--muvaffaqiyat)',
                          color: '#FFFFFF',
                        }
                      : {
                          backgroundColor: 'var(--fon)',
                          borderColor: 'var(--chegara)',
                          color: 'var(--matn)',
                        }
                  }
                >
                  {opt.is_correct ? <CheckCircle2 className="h-5 w-5" /> : opt.option_label}
                </button>
                <input
                  type="text"
                  value={opt.option_text}
                  onChange={(e) => handleOptionChange(opt.option_label, 'option_text', e.target.value)}
                  placeholder={`${opt.option_label} varianti matni (UZ lotin)`}
                  className="input-field"
                />
              </div>
            ))}
          </div>

          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            <span>{t('YHQ qoida izohi (UZ lotin) *')}</span>
            <textarea
              rows={3}
              required
              value={explanationText}
              onChange={(e) => setExplanationText(e.target.value)}
              placeholder="Nega aynan bu javob to'g'ri ekanini qisqa va tushunarli izohlang..."
              className="input-field py-2.5 leading-relaxed"
            />
          </label>

          {/* Ixtiyoriy RU tarjima bloki */}
          <div
            className="rounded-xl border"
            style={{ borderColor: 'var(--chegara)', backgroundColor: 'var(--fon)' }}
          >
            <button
              type="button"
              onClick={() => setShowRuSection((prev) => !prev)}
              className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-sm font-semibold"
            >
              <span>{t('Ruscha tarjima (RU — ixtiyoriy)')}</span>
              {showRuSection ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showRuSection && (
              <div
                className="flex flex-col gap-3 border-t p-4"
                style={{ borderColor: 'var(--chegara)' }}
              >
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  <span>{t('Savol matni (RU)')}</span>
                  <textarea
                    rows={2}
                    value={questionTextRu}
                    onChange={(e) => setQuestionTextRu(e.target.value)}
                    placeholder="Текст вопроса на русском..."
                    className="input-field py-2 text-sm"
                  />
                </label>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {options.map((opt) => (
                    <label key={`ru-${opt.option_label}`} className="flex flex-col gap-1 text-xs font-semibold">
                      <span>
                        {opt.option_label} ({t('RU')})
                      </span>
                      <input
                        type="text"
                        value={opt.option_text_ru ?? ''}
                        onChange={(e) =>
                          handleOptionChange(opt.option_label, 'option_text_ru', e.target.value)
                        }
                        placeholder={`Вариант ${opt.option_label} (RU)`}
                        className="input-field text-sm"
                      />
                    </label>
                  ))}
                </div>

                <label className="flex flex-col gap-1 text-xs font-semibold">
                  <span>{t('YHQ izohi (RU)')}</span>
                  <textarea
                    rows={2}
                    value={explanationTextRu}
                    onChange={(e) => setExplanationTextRu(e.target.value)}
                    placeholder="Пояснение к правилу ПДД..."
                    className="input-field py-2 text-sm"
                  />
                </label>
              </div>
            )}
          </div>

          {reportContext && (
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold">
              <input
                type="checkbox"
                checked={alsoResolveReport}
                onChange={(e) => setAlsoResolveReport(e.target.checked)}
                className="h-4 w-4 rounded accent-[var(--muvaffaqiyat)]"
              />
              <span>{t("Saqlangach ushbu shikoyatni «Hal qilindi» holatiga o'tkazish")}</span>
            </label>
          )}

          <div
            className="flex flex-col-reverse gap-2.5 border-t pt-4 sm:flex-row sm:justify-end"
            style={{ borderColor: 'var(--chegara)' }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="btn-secondary min-h-[44px] cursor-pointer rounded-xl px-5 text-sm font-semibold"
            >
              {t('Bekor qilish')}
            </button>
            <button
              type="submit"
              disabled={saving || uploadingImage}
              className="btn-primary inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{t(saving ? 'Saqlanmoqda...' : 'Saqlash')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
