import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
  XCircle,
} from 'lucide-react';
import { useState, type ChangeEvent } from 'react';
import { useScript } from '../../context/ScriptContext';
import {
  buildSampleCsvContent,
  parseQuestionImportFile,
  type ParsedImportSummary,
} from '../../lib/importParser';
import type {
  AdminCategory,
  AdminQuestion,
  BulkImportQuestionPayload,
  BulkImportResult,
} from '../../types/admin';

interface AdminImportTabProps {
  existingQuestions: AdminQuestion[];
  categories: AdminCategory[];
  onCommitImport: (items: BulkImportQuestionPayload[]) => Promise<BulkImportResult>;
}

export function AdminImportTab({
  existingQuestions,
  categories,
  onCommitImport,
}: AdminImportTabProps) {
  const { t } = useScript();
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [summary, setSummary] = useState<ParsedImportSummary | null>(null);
  const [filter, setFilter] = useState<'all' | 'valid' | 'duplicate' | 'error'>('all');
  const [parseError, setParseError] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<BulkImportResult | null>(null);

  const handleDownloadSample = () => {
    const csv = buildSampleCsvContent();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'avto-akademiya-savollar-shablon.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setParsing(true);
    setParseError(null);
    setImportResult(null);
    setSummary(null);
    try {
      const parsed = await parseQuestionImportFile(file, existingQuestions, categories);
      setSummary(parsed);
      setFilter('all');
    } catch (err) {
      setParseError(err instanceof Error ? err.message : "Faylni o'qib bo'lmadi.");
    } finally {
      setParsing(false);
    }
  };

  const handleCommit = async () => {
    if (!summary) return;
    const validPayloads = summary.rows
      .filter((r) => r.status === 'valid' && r.payload)
      .map((r) => r.payload as BulkImportQuestionPayload);

    if (validPayloads.length === 0) return;

    setImporting(true);
    setParseError(null);
    try {
      const res = await onCommitImport(validPayloads);
      setImportResult(res);
      setSummary(null);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : "Import amalga oshmadi.");
    } finally {
      setImporting(false);
    }
  };

  const visibleRows =
    summary?.rows.filter((r) => (filter === 'all' ? true : r.status === filter)) ?? [];

  return (
    <div className="flex flex-col gap-5">
      <section className="surface-card flex flex-col gap-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold">{t('Excel / CSV ommaviy import')}</h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
              {t(
                "`.xlsx` yoki `.csv` faylni yuklang — tizim avval bo'sh maydonlar va takroriy savollarni tekshiradi, tasdiqlaganingizdan so'ng to'g'ri qatorlarni bir urinishda bazaga qo'shadi."
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadSample}
            className="btn-secondary inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-semibold"
          >
            <Download className="h-4 w-4" />
            {t('Namunaviy CSV shablon')}
          </button>
        </div>

        <label
          className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-8 text-center transition-colors hover:border-[var(--asosiy)]"
          style={{ borderColor: 'var(--chegara)', backgroundColor: 'var(--fon)' }}
        >
          <span
            className="flex h-12 w-12 items-center justify-center rounded-2xl"
            style={{ backgroundColor: 'var(--asosiy-yumshoq)', color: 'var(--asosiy-matn)' }}
          >
            {parsing ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : (
              <FileSpreadsheet className="h-6 w-6" />
            )}
          </span>
          <div>
            <div className="text-sm font-bold">
              {t(parsing ? "Fayl tahlil qilinmoqda..." : "Excel (.xlsx) yoki CSV (.csv) faylni tanlang")}
            </div>
            <p className="mt-1 text-xs" style={{ color: 'var(--matn-ikkinchi)' }}>
              {t(
                'Majburiy ustunlar: question_text, option_a, option_b, correct_option (A/B/C/D), explanation_text'
              )}
            </p>
          </div>
          <span className="btn-primary inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 text-xs font-semibold">
            <Upload className="h-4 w-4" />
            {t('Fayl tanlash')}
          </span>
          <input
            type="file"
            accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={handleFileChange}
            disabled={parsing || importing}
            className="hidden"
          />
        </label>

        {parseError && (
          <div
            className="flex items-start gap-2.5 rounded-xl border p-3.5 text-sm"
            style={{
              backgroundColor: 'var(--xato-fon)',
              borderColor: 'var(--xato-chegara)',
              color: 'var(--xato)',
            }}
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{t(parseError)}</span>
          </div>
        )}

        {importResult && (
          <div
            className="flex flex-col gap-2 rounded-xl border p-4 text-sm"
            style={{
              backgroundColor: 'var(--muvaffaqiyat-fon)',
              borderColor: 'var(--muvaffaqiyat-chegara)',
            }}
          >
            <div className="flex items-center gap-2 font-extrabold" style={{ color: 'var(--muvaffaqiyat)' }}>
              <CheckCircle2 className="h-5 w-5" />
              <span>{t('Import muvaffaqiyatli yakunlandi!')}</span>
            </div>
            <p>
              {t(
                `Bazaga qo'shildi: ${importResult.inserted_count} ta · Takroriy deb o'tkazib yuborildi: ${importResult.skipped_duplicates} ta · Xato: ${importResult.failed_count} ta`
              )}
            </p>
          </div>
        )}
      </section>

      {summary && (
        <section className="surface-card flex flex-col gap-4 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold">
                {t('Tekshiruv natijasi')}: {summary.fileName}
              </h3>
              <p className="text-xs" style={{ color: 'var(--matn-ikkinchi)' }}>
                {t("Faqat «Tayyor» holatidagi qatorlar bazaga yoziladi; xato va takroriylar o'tkazib yuboriladi.")}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCommit()}
              disabled={importing || summary.validCount === 0}
              className="btn-primary inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl px-5 text-sm font-semibold"
            >
              {importing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>
                {t(
                  importing
                    ? 'Bazaga yozilmoqda...'
                    : `Tasdiqlash (${summary.validCount} ta savolni yozish)`
                )}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className="cursor-pointer rounded-xl border p-3 text-left"
              style={{
                borderColor: filter === 'all' ? 'var(--asosiy)' : 'var(--chegara)',
                backgroundColor: 'var(--fon)',
              }}
            >
              <div className="text-xs font-semibold" style={{ color: 'var(--matn-ikkinchi)' }}>
                {t('Jami qatorlar')}
              </div>
              <div className="mt-1 font-[Nunito] text-2xl font-extrabold">{summary.rows.length}</div>
            </button>

            <button
              type="button"
              onClick={() => setFilter('valid')}
              className="cursor-pointer rounded-xl border p-3 text-left"
              style={{
                borderColor: filter === 'valid' ? 'var(--muvaffaqiyat)' : 'var(--chegara)',
                backgroundColor: 'var(--muvaffaqiyat-fon)',
              }}
            >
              <div className="text-xs font-semibold" style={{ color: 'var(--muvaffaqiyat)' }}>
                {t('Tayyor')}
              </div>
              <div
                className="mt-1 font-[Nunito] text-2xl font-extrabold"
                style={{ color: 'var(--muvaffaqiyat)' }}
              >
                {summary.validCount}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFilter('duplicate')}
              className="cursor-pointer rounded-xl border p-3 text-left"
              style={{
                borderColor: filter === 'duplicate' ? 'var(--urgu)' : 'var(--chegara)',
                backgroundColor: 'var(--urgu-fon)',
              }}
            >
              <div className="text-xs font-semibold" style={{ color: 'var(--urgu)' }}>
                {t('Takroriy')}
              </div>
              <div
                className="mt-1 font-[Nunito] text-2xl font-extrabold"
                style={{ color: 'var(--urgu)' }}
              >
                {summary.duplicateCount}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFilter('error')}
              className="cursor-pointer rounded-xl border p-3 text-left"
              style={{
                borderColor: filter === 'error' ? 'var(--xato)' : 'var(--chegara)',
                backgroundColor: 'var(--xato-fon)',
              }}
            >
              <div className="text-xs font-semibold" style={{ color: 'var(--xato)' }}>
                {t('Xato qatorlar')}
              </div>
              <div
                className="mt-1 font-[Nunito] text-2xl font-extrabold"
                style={{ color: 'var(--xato)' }}
              >
                {summary.errorCount}
              </div>
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border" style={{ borderColor: 'var(--chegara)' }}>
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr
                  className="border-b text-xs font-bold"
                  style={{
                    backgroundColor: 'var(--fon)',
                    borderColor: 'var(--chegara)',
                    color: 'var(--matn-ikkinchi)',
                  }}
                >
                  <th className="px-3.5 py-2.5">{t('Qator')}</th>
                  <th className="px-3.5 py-2.5">{t('Holat')}</th>
                  <th className="px-3.5 py-2.5">{t('Savol matni')}</th>
                  <th className="px-3.5 py-2.5">{t('Kategoriya')}</th>
                  <th className="px-3.5 py-2.5">{t('Javob')}</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => (
                  <tr
                    key={row.rowNumber}
                    className="border-b last:border-b-0"
                    style={{ borderColor: 'var(--chegara)' }}
                  >
                    <td className="px-3.5 py-3 font-semibold">#{row.rowNumber}</td>
                    <td className="px-3.5 py-3">
                      {row.status === 'valid' && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold"
                          style={{
                            backgroundColor: 'var(--muvaffaqiyat-fon)',
                            color: 'var(--muvaffaqiyat)',
                          }}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {t('Tayyor')}
                        </span>
                      )}
                      {row.status === 'duplicate' && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold"
                          style={{
                            backgroundColor: 'var(--urgu-fon)',
                            color: 'var(--urgu)',
                          }}
                        >
                          <Copy className="h-3.5 w-3.5" />
                          {t('Takroriy')}
                        </span>
                      )}
                      {row.status === 'error' && (
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold"
                          style={{
                            backgroundColor: 'var(--xato-fon)',
                            color: 'var(--xato)',
                          }}
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {t('Xato')}
                        </span>
                      )}
                    </td>
                    <td className="max-w-[360px] px-3.5 py-3">
                      <div className="line-clamp-2 font-medium">{t(row.questionPreview)}</div>
                      {row.errors.length > 0 && (
                        <div className="mt-1 text-xs font-semibold" style={{ color: 'var(--xato)' }}>
                          {row.errors.map((e) => t(e)).join(' · ')}
                        </div>
                      )}
                    </td>
                    <td className="px-3.5 py-3 text-xs" style={{ color: 'var(--matn-ikkinchi)' }}>
                      {t(row.categoryLabel)}
                    </td>
                    <td className="px-3.5 py-3 font-bold">{row.correctLabel}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
