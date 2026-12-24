import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  FileSpreadsheet,
  FolderKanban,
  HelpCircle,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { useScript } from '../../context/ScriptContext';
import type { AdminDashboardStats, AdminSection } from '../../types/admin';
import type { ExamSettings } from '../../types/quiz';

interface AdminOverviewTabProps {
  stats: AdminDashboardStats | null;
  examSettings: ExamSettings;
  onNavigate: (section: AdminSection) => void;
  onOpenNewQuestion: () => void;
}

export function AdminOverviewTab({
  stats,
  examSettings,
  onNavigate,
  onOpenNewQuestion,
}: AdminOverviewTabProps) {
  const { t } = useScript();

  const cards = [
    {
      label: 'Jami savollar',
      value: stats?.total_questions ?? 0,
      sub: `${stats?.total_categories ?? 0} ta kategoriya`,
      icon: HelpCircle,
      color: 'var(--asosiy-matn)',
      bg: 'var(--asosiy-yumshoq)',
      section: 'questions' as AdminSection,
    },
    {
      label: 'Foydalanuvchilar',
      value: stats?.total_users ?? 0,
      sub: "Ro'yxatdan o'tgan hisoblar",
      icon: Users,
      color: 'var(--muvaffaqiyat)',
      bg: 'var(--muvaffaqiyat-fon)',
      section: 'overview' as AdminSection,
    },
    {
      label: 'Bugungi testlar',
      value: stats?.today_attempts ?? 0,
      sub: 'Toshkent vaqti bilan bugun',
      icon: ClipboardCheck,
      color: 'var(--asosiy-matn)',
      bg: 'var(--asosiy-yumshoq)',
      section: 'settings' as AdminSection,
    },
    {
      label: 'Ochiq shikoyatlar',
      value: stats?.open_reports ?? 0,
      sub: `Jami shikoyatlar: ${stats?.total_reports ?? 0}`,
      icon: AlertTriangle,
      color: (stats?.open_reports ?? 0) > 0 ? 'var(--xato)' : 'var(--muvaffaqiyat)',
      bg: (stats?.open_reports ?? 0) > 0 ? 'var(--xato-fon)' : 'var(--muvaffaqiyat-fon)',
      section: 'reports' as AdminSection,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNavigate(card.section)}
              className="surface-card flex cursor-pointer flex-col gap-3 rounded-2xl p-5 text-left transition-transform hover:-translate-y-0.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-sm font-semibold"
                  style={{ color: 'var(--matn-ikkinchi)' }}
                >
                  {t(card.label)}
                </span>
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{ backgroundColor: card.bg, color: card.color }}
                >
                  <Icon className="h-5 w-5" />
                </span>
              </div>
              <div className="font-[Nunito] text-3xl font-extrabold leading-none">
                {card.value}
              </div>
              <p className="text-xs font-medium" style={{ color: 'var(--matn-ikkinchi)' }}>
                {t(card.sub)}
              </p>
            </button>
          );
        })}
      </div>

      <section className="surface-card flex flex-col gap-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold">{t('Tezkor boshqaruv')}</h2>
            <p className="text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
              {t("Savollar bazasi, ommaviy import va rasmiy imtihon qoidalarini bir joydan boshqaring.")}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNewQuestion}
            className="btn-primary inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-semibold"
          >
            <BookOpen className="h-4 w-4" />
            {t("Yangi savol qo'shish")}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => onNavigate('import')}
            className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-4 text-left transition-colors hover:border-[var(--asosiy)]"
            style={{ borderColor: 'var(--chegara)', backgroundColor: 'var(--fon)' }}
          >
            <div className="flex items-center gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{ backgroundColor: 'var(--asosiy-yumshoq)', color: 'var(--asosiy-matn)' }}
              >
                <FileSpreadsheet className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-bold">{t('Excel / CSV import')}</div>
                <div className="text-xs" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t("Ommaviy savol yuklash")}
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0" style={{ color: 'var(--matn-ikkinchi)' }} />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('categories')}
            className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-4 text-left transition-colors hover:border-[var(--asosiy)]"
            style={{ borderColor: 'var(--chegara)', backgroundColor: 'var(--fon)' }}
          >
            <div className="flex items-center gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{ backgroundColor: 'var(--urgu-fon)', color: 'var(--urgu)' }}
              >
                <FolderKanban className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-bold">{t('Kategoriyalar')}</div>
                <div className="text-xs" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t("Mavzu va yo'l belgilari")}
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0" style={{ color: 'var(--matn-ikkinchi)' }} />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-4 text-left transition-colors hover:border-[var(--asosiy)]"
            style={{ borderColor: 'var(--chegara)', backgroundColor: 'var(--fon)' }}
          >
            <div className="flex items-center gap-3">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{ backgroundColor: 'var(--muvaffaqiyat-fon)', color: 'var(--muvaffaqiyat)' }}
              >
                <SlidersHorizontal className="h-5 w-5" />
              </span>
              <div>
                <div className="text-sm font-bold">{t('Rasmiy imtihon qoidasi')}</div>
                <div className="text-xs" style={{ color: 'var(--matn-ikkinchi)' }}>
                  {t(
                    `${examSettings.question_count} savol · ${examSettings.time_limit_minutes} daq · ${examSettings.pass_threshold}/${examSettings.question_count}`
                  )}
                </div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0" style={{ color: 'var(--matn-ikkinchi)' }} />
          </button>
        </div>
      </section>
    </div>
  );
}
