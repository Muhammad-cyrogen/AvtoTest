import { AlertCircle, Edit3, Loader2, Plus, Trash2, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useScript } from '../../context/ScriptContext';
import type { AdminCategory, AdminCategoryInput } from '../../types/admin';
import type { CategoryKind } from '../../types/quiz';

interface AdminCategoriesTabProps {
  categories: AdminCategory[];
  questionCounts: Record<string, number>;
  onSaveCategory: (input: AdminCategoryInput) => Promise<void>;
  onDeleteCategory: (id: string) => Promise<void>;
}

function slugifyTitle(text: string): string {
  return text
    .toLowerCase()
    .replace(/o['’`]/g, 'o')
    .replace(/g['’`]/g, 'g')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

const ICON_OPTIONS = [
  { value: 'book', label: 'Kitob (book)' },
  { value: 'git-fork', label: 'Chorraha (git-fork)' },
  { value: 'gauge', label: 'Tezlik (gauge)' },
  { value: 'circle-parking-off', label: "To'xtash (circle-parking-off)" },
  { value: 'traffic-cone', label: 'Svetofor (traffic-cone)' },
  { value: 'arrow-left-right', label: 'Manyovr (arrow-left-right)' },
  { value: 'octagon-alert', label: 'Imtiyoz belgisi (octagon-alert)' },
  { value: 'ban', label: 'Taqiqlovchi (ban)' },
  { value: 'triangle-alert', label: 'Ogohlantiruvchi (triangle-alert)' },
];

export function AdminCategoriesTab({
  categories,
  questionCounts,
  onSaveCategory,
  onDeleteCategory,
}: AdminCategoriesTabProps) {
  const { t } = useScript();
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [titleRu, setTitleRu] = useState('');
  const [slug, setSlug] = useState('');
  const [kind, setKind] = useState<CategoryKind>('topic');
  const [description, setDescription] = useState('');
  const [iconKey, setIconKey] = useState('book');
  const [orderIndex, setOrderIndex] = useState(1);

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setTitleRu('');
    setSlug('');
    setKind('topic');
    setDescription('');
    setIconKey('book');
    setOrderIndex(categories.length + 1);
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (cat: AdminCategory) => {
    setEditing(cat);
    setTitle(cat.title);
    setTitleRu(cat.title_ru ?? '');
    setSlug(cat.slug);
    setKind(cat.kind);
    setDescription(cat.description);
    setIconKey(cat.icon_key);
    setOrderIndex(cat.order_index);
    setError(null);
    setFormOpen(true);
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!editing) {
      setSlug(slugifyTitle(val));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 2) {
      setError("Kategoriya nomi kamida 2 ta belgidan iborat bo'lishi kerak.");
      return;
    }

    const cleanSlug = slugifyTitle(slug || title);
    if (!cleanSlug) {
      setError("Slug lotin harflari va raqamlardan iborat bo'lishi kerak.");
      return;
    }

    setSaving(true);
    try {
      await onSaveCategory({
        id: editing?.id,
        slug: cleanSlug,
        kind,
        title: title.trim(),
        title_ru: titleRu.trim() || null,
        description: description.trim(),
        icon_key: iconKey,
        order_index: Number(orderIndex) || 0,
      });
      setFormOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kategoriyani saqlab bo'lmadi.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: AdminCategory) => {
    const count = questionCounts[cat.id] ?? 0;
    const msg =
      count > 0
        ? `«${cat.title}» kategoriyasida ${count} ta savol bor. O'chirilsa savollar kategoriyasiz qoladi. Davom etasizmi?`
        : `«${cat.title}» kategoriyasini o'chirishni tasdiqlaysizmi?`;
    if (!window.confirm(msg)) return;

    setDeletingId(cat.id);
    try {
      await onDeleteCategory(cat.id);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="surface-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 sm:p-5">
        <div>
          <h2 className="text-lg font-extrabold">
            {t('Kategoriyalar')} ({categories.length})
          </h2>
          <p className="text-xs" style={{ color: 'var(--matn-ikkinchi)' }}>
            {t("YHQ mavzulari va yo'l belgilari toifalarini boshqaring.")}
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="btn-primary inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-semibold"
        >
          <Plus className="h-4 w-4" />
          {t("Yangi kategoriya")}
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="surface-card flex flex-col gap-4 rounded-2xl p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-extrabold">
              {t(editing ? 'Kategoriyani tahrirlash' : "Yangi kategoriya qo'shish")}
            </h3>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="btn-secondary flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {error && (
            <div
              className="flex items-start gap-2 rounded-xl border p-3 text-sm"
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
              <span>{t('Nomi (UZ lotin) *')}</span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Masalan: Temir yo'l kesishmalari"
                className="input-field"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              <span>{t('Slug (noyob kod) *')}</span>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="temir-yol-kesishmalari"
                className="input-field"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              <span>{t('Turi')}</span>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as CategoryKind)}
                className="input-field"
              >
                <option value="topic">{t('YHQ mavzusi (topic)')}</option>
                <option value="road_sign">{t("Yo'l belgilari toifasi (road_sign)")}</option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              <span>{t('Nomi (RU — ixtiyoriy)')}</span>
              <input
                type="text"
                value={titleRu}
                onChange={(e) => setTitleRu(e.target.value)}
                placeholder="Железнодорожные переезды"
                className="input-field"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              <span>{t('Ikonka')}</span>
              <select
                value={iconKey}
                onChange={(e) => setIconKey(e.target.value)}
                className="input-field"
              >
                {ICON_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {t(opt.label)}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-semibold">
              <span>{t('Tartib raqami')}</span>
              <input
                type="number"
                min={0}
                max={999}
                value={orderIndex}
                onChange={(e) => setOrderIndex(Number(e.target.value))}
                className="input-field"
              />
            </label>
          </div>

          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            <span>{t('Qisqa tavsif')}</span>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ushbu mavzuda qaysi qoidalar tekshirilishi haqida 1 jumla..."
              className="input-field py-2.5"
            />
          </label>

          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="btn-secondary min-h-[44px] cursor-pointer rounded-xl px-5 text-sm font-semibold"
            >
              {t('Bekor qilish')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-5 text-sm font-semibold"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{t(saving ? 'Saqlanmoqda...' : 'Saqlash')}</span>
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {categories.map((cat) => (
          <article
            key={cat.id}
            className="surface-card flex flex-col justify-between gap-3 rounded-2xl p-4 sm:p-5"
          >
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className="rounded-full px-2.5 py-0.5 text-xs font-bold"
                  style={
                    cat.kind === 'road_sign'
                      ? { backgroundColor: 'var(--urgu-fon)', color: 'var(--urgu)' }
                      : { backgroundColor: 'var(--asosiy-yumshoq)', color: 'var(--asosiy-matn)' }
                  }
                >
                  {t(cat.kind === 'road_sign' ? "Yo'l belgilari" : 'YHQ mavzusi')}
                </span>
                <span className="text-xs font-semibold" style={{ color: 'var(--matn-ikkinchi)' }}>
                  #{cat.order_index} · {cat.slug}
                </span>
              </div>

              <h3 className="text-base font-extrabold">{t(cat.title)}</h3>
              {cat.description && (
                <p className="text-xs leading-relaxed" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t(cat.description)}
                </p>
              )}
            </div>

            <div
              className="flex items-center justify-between gap-2 border-t pt-3"
              style={{ borderColor: 'var(--chegara)' }}
            >
              <span className="text-xs font-bold" style={{ color: 'var(--asosiy-matn)' }}>
                {questionCounts[cat.id] ?? 0} {t('ta savol')}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  className="btn-secondary inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  {t('Tahrirlash')}
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(cat)}
                  disabled={deletingId === cat.id}
                  className="btn-secondary inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
                  style={{ color: 'var(--xato)' }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t("O'chirish")}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
