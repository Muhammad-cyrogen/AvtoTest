import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Edit3,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useScript } from '../../context/ScriptContext';
import type { AdminReport, ReportStatus } from '../../types/admin';

interface AdminReportsTabProps {
  reports: AdminReport[];
  onEditReportedQuestion: (report: AdminReport) => void;
  onUpdateStatus: (reportId: string, status: ReportStatus) => Promise<void>;
}

const STATUS_META: Record<
  ReportStatus,
  { label: string; color: string; bg: string }
> = {
  open: { label: 'Ochiq', color: 'var(--xato)', bg: 'var(--xato-fon)' },
  reviewed: { label: "Ko'rib chiqilmoqda", color: 'var(--urgu)', bg: 'var(--urgu-fon)' },
  resolved: { label: 'Hal qilindi', color: 'var(--muvaffaqiyat)', bg: 'var(--muvaffaqiyat-fon)' },
  dismissed: { label: 'Rad etildi', color: 'var(--matn-ikkinchi)', bg: 'var(--fon)' },
};

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('uz-UZ', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function AdminReportsTab({
  reports,
  onEditReportedQuestion,
  onUpdateStatus,
}: AdminReportsTabProps) {
  const { t } = useScript();
  const [filter, setFilter] = useState<'all' | ReportStatus>('open');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const counts = useMemo(() => {
    return {
      all: reports.length,
      open: reports.filter((r) => r.status === 'open').length,
      reviewed: reports.filter((r) => r.status === 'reviewed').length,
      resolved: reports.filter((r) => r.status === 'resolved').length,
      dismissed: reports.filter((r) => r.status === 'dismissed').length,
    };
  }, [reports]);

  const filtered = useMemo(() => {
    if (filter === 'all') return reports;
    return reports.filter((r) => r.status === filter);
  }, [reports, filter]);

  const handleStatusChange = async (reportId: string, status: ReportStatus) => {
    setUpdatingId(reportId);
    try {
      await onUpdateStatus(reportId, status);
    } finally {
      setUpdatingId(null);
    }
  };

  const tabs: { id: 'all' | ReportStatus; label: string; count: number }[] = [
    { id: 'open', label: 'Ochiq', count: counts.open },
    { id: 'all', label: 'Barchasi', count: counts.all },
    { id: 'resolved', label: 'Hal qilindi', count: counts.resolved },
    { id: 'dismissed', label: 'Rad etildi', count: counts.dismissed },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="surface-card flex flex-col gap-3 rounded-2xl p-4 sm:p-5">
        <div>
          <h2 className="text-lg font-extrabold">{t('Foydalanuvchi shikoyatlari')}</h2>
          <p className="text-xs" style={{ color: 'var(--matn-ikkinchi)' }}>
            {t(
              "Shikoyatni ochib, bog'langan savolni darhol tahrirlang va holatini «Hal qilindi» ga o'tkazing."
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-full border px-3.5 text-xs font-bold transition-colors"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--asosiy)',
                        borderColor: 'var(--asosiy)',
                        color: '#FFFFFF',
                      }
                    : {
                        backgroundColor: 'var(--fon)',
                        borderColor: 'var(--chegara)',
                        color: 'var(--matn)',
                      }
                }
              >
                <span>{t(tab.label)}</span>
                <span className="opacity-80">({tab.count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card flex flex-col items-center gap-2 rounded-2xl p-8 text-center">
          <CheckCircle2 className="h-10 w-10" style={{ color: 'var(--muvaffaqiyat)' }} />
          <p className="text-sm font-bold">{t("Bu bo'limda shikoyatlar yo'q")}</p>
          <p className="text-xs" style={{ color: 'var(--matn-ikkinchi)' }}>
            {t("Foydalanuvchilar test paytida xato haqida xabar yuborsa, shu yerda ko'rinadi.")}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((report) => {
            const meta = STATUS_META[report.status];
            const busy = updatingId === report.id;
            return (
              <article
                key={report.id}
                className="surface-card flex flex-col gap-4 rounded-2xl p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold"
                      style={{ backgroundColor: meta.bg, color: meta.color }}
                    >
                      <AlertTriangle className="h-3 w-3" />
                      {t(meta.label)}
                    </span>
                    <span
                      className="rounded-lg px-2 py-0.5 font-bold"
                      style={{
                        backgroundColor: 'var(--asosiy-yumshoq)',
                        color: 'var(--asosiy-matn)',
                      }}
                    >
                      {t(`Savol #${report.question_order_index}`)}
                    </span>
                    <span style={{ color: 'var(--matn-ikkinchi)' }}>
                      {t(report.question_topic_title)}
                    </span>
                  </div>

                  <span
                    className="inline-flex items-center gap-1 text-xs"
                    style={{ color: 'var(--matn-ikkinchi)' }}
                  >
                    <Clock className="h-3.5 w-3.5" />
                    {formatDateTime(report.created_at)}
                  </span>
                </div>

                <div
                  className="rounded-xl border p-3.5"
                  style={{
                    backgroundColor: 'var(--urgu-fon)',
                    borderColor: 'var(--urgu-chegara)',
                  }}
                >
                  <div className="text-xs font-bold" style={{ color: 'var(--urgu)' }}>
                    {t('Shikoyat sababi')} (
                    {report.reporter_name || report.reporter_email || t('Mehmon')}):
                  </div>
                  <p className="mt-1 text-sm font-medium leading-relaxed">{report.reason}</p>
                </div>

                <div className="text-sm leading-relaxed" style={{ color: 'var(--matn-ikkinchi)' }}>
                  <span className="font-bold" style={{ color: 'var(--matn)' }}>
                    {t('Savol')}:{' '}
                  </span>
                  {t(report.question_text)}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onEditReportedQuestion(report)}
                    className="btn-primary inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    {t('Savolni tahrirlash')}
                  </button>

                  {report.status !== 'resolved' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleStatusChange(report.id, 'resolved')}
                      className="btn-secondary inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                      style={{ color: 'var(--muvaffaqiyat)' }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {t('Hal qilindi')}
                    </button>
                  )}

                  {report.status !== 'dismissed' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleStatusChange(report.id, 'dismissed')}
                      className="btn-secondary inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      {t('Rad etish')}
                    </button>
                  )}

                  {report.status !== 'open' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleStatusChange(report.id, 'open')}
                      className="btn-secondary inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      {t('Qayta ochish')}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
