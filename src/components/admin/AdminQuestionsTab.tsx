import {
  CheckCircle2,
  Edit3,
  Image as ImageIcon,
  Plus,
  Search,
  Signpost,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useScript } from '../../context/ScriptContext';
import { resolveQuestionImageUrl } from '../../services/storageService';
import type { AdminCategory, AdminQuestion } from '../../types/admin';

interface AdminQuestionsTabProps {
  questions: AdminQuestion[];
  categories: AdminCategory[];
  onAddQuestion: () => void;
  onEditQuestion: (question: AdminQuestion) => void;
  onDeleteQuestion: (id: string) => Promise<void>;
}

const DIFFICULTY_LABELS: Record<'easy' | 'medium' | 'hard', string> = {
  easy: 'Oson',
  medium: "O'rtacha",
  hard: 'Qiyin',
};

export function AdminQuestionsTab({
  questions,
  categories,
  onAddQuestion,
  onEditQuestion,
  onDeleteQuestion,
}: AdminQuestionsTabProps) {
  const { t } = useScript();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredQuestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      if (categoryFilter !== 'all' && item.category_id !== categoryFilter) {
        return false;
      }
      if (difficultyFilter !== 'all' && item.difficulty !== difficultyFilter) {
        return false;
      }
      if (q) {
        const hay = `${item.order_index} ${item.question_text} ${item.topic_title} ${item.rule_reference}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [questions, search, categoryFilter, difficultyFilter]);

  const handleDelete = async (item: AdminQuestion) => {
    const ok = window.confirm(
      `#${item.order_index} savolni bazadan o'chirishni tasdiqlaysizmi? Bu amalni ortga qaytarib bo'lmaydi.`
    );
    if (!ok) return;
    setDeletingId(item.id);
    try {
      await onDeleteQuestion(item.id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="surface-card flex flex-col gap-3 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold">
              {t('Savollar bazasi')} ({filteredQuestions.length} / {questions.length})
            </h2>
            <p className="text-xs" style={{ color: 'var(--matn-ikkinchi)' }}>
              {t("Qo'shilgan yoki tahrirlangan savollar darhol barcha testlarda aks etadi.")}
            </p>
          </div>
          <button
            type="button"
            onClick={onAddQuestion}
            className="btn-primary inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            {t("Yangi savol qo'shish")}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative sm:col-span-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
              style={{ color: 'var(--matn-ikkinchi)' }}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("Savol matni yoki raqami bo'yicha qidirish...")}
              className="input-field pl-10 text-sm"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="input-field text-sm"
          >
            <option value="all">{t('Barcha kategoriyalar')}</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {t(cat.title)}
              </option>
            ))}
          </select>

          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className="input-field text-sm"
          >
            <option value="all">{t('Barcha qiyinlik darajalari')}</option>
            <option value="easy">{t('Oson')}</option>
            <option value="medium">{t("O'rtacha")}</option>
            <option value="hard">{t('Qiyin')}</option>
          </select>
        </div>
      </div>

      {filteredQuestions.length === 0 ? (
        <div className="surface-card flex flex-col items-center gap-3 rounded-2xl p-8 text-center">
          <p className="text-sm font-semibold" style={{ color: 'var(--matn-ikkinchi)' }}>
            {t("Qidiruv yoki filtrga mos savollar topilmadi.")}
          </p>
          <button
            type="button"
            onClick={onAddQuestion}
            className="btn-primary inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-5 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            {t("Yangi savol qo'shish")}
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filteredQuestions.map((item) => {
            const correctOpt = item.options.find((o) => o.is_correct);
            const resolvedImg = resolveQuestionImageUrl(item.image_url);
            return (
              <article
                key={item.id}
                className="surface-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  {resolvedImg && (
                    <img
                      src={resolvedImg}
                      alt=""
                      className="h-16 w-16 shrink-0 rounded-xl border object-contain p-1"
                      style={{ borderColor: 'var(--chegara)', backgroundColor: 'var(--fon)' }}
                    />
                  )}
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                      <span
                        className="rounded-lg px-2 py-0.5 font-extrabold"
                        style={{
                          backgroundColor: 'var(--asosiy-yumshoq)',
                          color: 'var(--asosiy-matn)',
                        }}
                      >
                        #{item.order_index}
                      </span>
                      <span
                        className="rounded-full border px-2.5 py-0.5"
                        style={{ borderColor: 'var(--chegara)', color: 'var(--matn-ikkinchi)' }}
                      >
                        {t(item.topic_title)}
                      </span>
                      <span
                        className="rounded-full px-2.5 py-0.5"
                        style={{
                          backgroundColor: 'var(--fon)',
                          color: 'var(--matn-ikkinchi)',
                        }}
                      >
                        {t(DIFFICULTY_LABELS[item.difficulty])}
                      </span>
                      {item.is_road_sign && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5"
                          style={{ backgroundColor: 'var(--urgu-fon)', color: 'var(--urgu)' }}
                        >
                          <Signpost className="h-3 w-3" />
                          {t("Yo'l belgisi")}
                        </span>
                      )}
                      {item.image_url && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5"
                          style={{
                            backgroundColor: 'var(--asosiy-yumshoq)',
                            color: 'var(--asosiy-matn)',
                          }}
                        >
                          <ImageIcon className="h-3 w-3" />
                          {t('Rasmli')}
                        </span>
                      )}
                      {item.question_text_ru && (
                        <span
                          className="rounded-full px-2 py-0.5"
                          style={{ backgroundColor: 'var(--fon)', color: 'var(--matn-ikkinchi)' }}
                        >
                          RU
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold leading-snug">{t(item.question_text)}</h3>

                    {correctOpt && (
                      <div
                        className="inline-flex items-start gap-1.5 text-xs font-semibold"
                        style={{ color: 'var(--muvaffaqiyat)' }}
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>
                          {correctOpt.option_label}: {t(correctOpt.option_text)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch">
                  <button
                    type="button"
                    onClick={() => onEditQuestion(item)}
                    className="btn-secondary inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold sm:flex-none"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    {t('Tahrirlash')}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item)}
                    disabled={deletingId === item.id}
                    className="btn-secondary inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold sm:flex-none"
                    style={{ color: 'var(--xato)' }}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {t(deletingId === item.id ? "O'chirilmoqda..." : "O'chirish")}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
