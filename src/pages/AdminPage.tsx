import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  FileSpreadsheet,
  FolderKanban,
  HelpCircle,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminCategoriesTab } from '../components/admin/AdminCategoriesTab';
import { AdminImportTab } from '../components/admin/AdminImportTab';
import { AdminOverviewTab } from '../components/admin/AdminOverviewTab';
import { AdminQuestionFormModal } from '../components/admin/AdminQuestionFormModal';
import { AdminQuestionsTab } from '../components/admin/AdminQuestionsTab';
import { AdminReportsTab } from '../components/admin/AdminReportsTab';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';
import { useScript } from '../context/ScriptContext';
import {
  bulkImportAdminQuestions,
  deleteAdminCategory,
  deleteAdminQuestion,
  fetchAdminCategories,
  fetchAdminDashboardStats,
  fetchAdminExamSettings,
  fetchAdminQuestions,
  fetchAdminReports,
  saveAdminCategory,
  saveAdminQuestion,
  updateAdminExamSettings,
  updateAdminReportStatus,
} from '../services/adminService';
import type {
  AdminCategory,
  AdminCategoryInput,
  AdminDashboardStats,
  AdminQuestion,
  AdminQuestionInput,
  AdminReport,
  AdminSection,
  BulkImportQuestionPayload,
  ReportStatus,
} from '../types/admin';
import type { ExamSettings } from '../types/quiz';

interface AdminPageProps {
  onGoHome: () => void;
  onDataChanged: () => void;
}

const DEFAULT_SETTINGS: ExamSettings = {
  question_count: 20,
  time_limit_minutes: 25,
  pass_threshold: 18,
  guest_question_limit: 20,
  guest_exam_limit: 1,
};

export function AdminPage({ onGoHome, onDataChanged }: AdminPageProps) {
  const { t } = useScript();
  const [section, setSection] = useState<AdminSection>('overview');

  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [questions, setQuestions] = useState<AdminQuestion[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [examSettings, setExamSettings] = useState<ExamSettings>(DEFAULT_SETTINGS);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [questionModalOpen, setQuestionModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<AdminQuestion | null>(null);
  const [reportContext, setReportContext] = useState<{ reportId: string; reason: string } | null>(
    null
  );

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 3500);
  }, []);

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const [statsRes, questionsRes, categoriesRes, reportsRes, settingsRes] = await Promise.all([
        fetchAdminDashboardStats(),
        fetchAdminQuestions(),
        fetchAdminCategories(),
        fetchAdminReports('all'),
        fetchAdminExamSettings(),
      ]);
      setStats(statsRes);
      setQuestions(questionsRes);
      setCategories(categoriesRes);
      setReports(reportsRes);
      setExamSettings({
        question_count: settingsRes.question_count,
        time_limit_minutes: settingsRes.time_limit_minutes,
        pass_threshold: settingsRes.pass_threshold,
        guest_question_limit: settingsRes.guest_question_limit,
        guest_exam_limit: settingsRes.guest_exam_limit,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Admin ma'lumotlarini yuklab bo'lmadi. Internetni tekshirib qayta urinib ko'ring."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAll(false);
  }, [loadAll]);

  const questionCountsByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const q of questions) {
      if (q.category_id) {
        counts[q.category_id] = (counts[q.category_id] ?? 0) + 1;
      }
    }
    return counts;
  }, [questions]);

  const openNewQuestionModal = () => {
    setEditingQuestion(null);
    setReportContext(null);
    setQuestionModalOpen(true);
  };

  const openEditQuestionModal = (q: AdminQuestion) => {
    setEditingQuestion(q);
    setReportContext(null);
    setQuestionModalOpen(true);
  };

  const openEditFromReport = (report: AdminReport) => {
    const matched = questions.find((q) => q.id === report.question_id);
    if (!matched) {
      setError("Bog'langan savol topilmadi. Sahifani yangilab ko'ring.");
      return;
    }
    setEditingQuestion(matched);
    setReportContext({ reportId: report.id, reason: report.reason });
    setQuestionModalOpen(true);
  };

  const handleSaveQuestion = async (input: AdminQuestionInput, resolveReportId?: string) => {
    await saveAdminQuestion(input);
    if (resolveReportId) {
      await updateAdminReportStatus(resolveReportId, 'resolved');
    }
    await loadAll(true);
    onDataChanged();
    showToast(
      input.id
        ? resolveReportId
          ? "Savol yangilandi va shikoyat «Hal qilindi» holatiga o'tkazildi."
          : 'Savol muvaffaqiyatli yangilandi.'
        : "Yangi savol qo'shildi va testlarga chiqarildi."
    );
  };

  const handleDeleteQuestion = async (id: string) => {
    await deleteAdminQuestion(id);
    await loadAll(true);
    onDataChanged();
    showToast("Savol bazadan o'chirildi.");
  };

  const handleSaveCategory = async (input: AdminCategoryInput) => {
    await saveAdminCategory(input);
    await loadAll(true);
    onDataChanged();
    showToast(input.id ? 'Kategoriya yangilandi.' : "Yangi kategoriya qo'shildi.");
  };

  const handleDeleteCategory = async (id: string) => {
    await deleteAdminCategory(id);
    await loadAll(true);
    onDataChanged();
    showToast("Kategoriya o'chirildi.");
  };

  const handleBulkImport = async (items: BulkImportQuestionPayload[]) => {
    const res = await bulkImportAdminQuestions(items);
    await loadAll(true);
    onDataChanged();
    showToast(`Import yakunlandi: ${res.inserted_count} ta yangi savol qo'shildi.`);
    return res;
  };

  const handleUpdateReportStatus = async (reportId: string, status: ReportStatus) => {
    await updateAdminReportStatus(reportId, status);
    await loadAll(true);
    showToast('Shikoyat holati yangilandi.');
  };

  const handleSaveExamSettings = async (next: ExamSettings) => {
    const updated = await updateAdminExamSettings(next);
    setExamSettings({
      question_count: updated.question_count,
      time_limit_minutes: updated.time_limit_minutes,
      pass_threshold: updated.pass_threshold,
      guest_question_limit: updated.guest_question_limit,
      guest_exam_limit: updated.guest_exam_limit,
    });
    onDataChanged();
    showToast('Rasmiy imtihon sozlamalari saqlandi.');
  };

  const openReportsCount = stats?.open_reports ?? reports.filter((r) => r.status === 'open').length;

  const navItems: {
    id: AdminSection;
    label: string;
    icon: typeof BarChart3;
    badge?: number;
    badgeDanger?: boolean;
  }[] = [
    { id: 'overview', label: 'Statistika', icon: BarChart3 },
    { id: 'questions', label: 'Savollar', icon: HelpCircle, badge: questions.length },
    { id: 'categories', label: 'Kategoriyalar', icon: FolderKanban, badge: categories.length },
    { id: 'import', label: 'Excel / CSV import', icon: FileSpreadsheet },
    {
      id: 'reports',
      label: 'Shikoyatlar',
      icon: AlertTriangle,
      badge: openReportsCount,
      badgeDanger: openReportsCount > 0,
    },
    { id: 'settings', label: 'Imtihon sozlamalari', icon: SlidersHorizontal },
  ];

  return (
    <main className="mx-auto flex w-full max-w-[1040px] flex-1 flex-col gap-5 px-4 py-6 sm:px-6">
      {/* Yuqori sarlavha */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: 'var(--muvaffaqiyat-fon)',
              color: 'var(--muvaffaqiyat)',
            }}
          >
            <ShieldCheck className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold leading-tight">{t('Admin paneli')}</h1>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--matn-ikkinchi)' }}>
              {t('Savollar bazasi, import, shikoyatlar va imtihon qoidalari boshqaruvi')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAll(true)}
            disabled={refreshing}
            className="btn-secondary inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{t('Yangilash')}</span>
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="btn-secondary inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t('Bosh sahifaga')}</span>
          </button>
        </div>
      </div>

      {/* Himoyalangan navigatsiya (6 bo'lim) */}
      <nav
        aria-label={t('Admin paneli navigatsiyasi')}
        className="surface-card flex gap-1.5 overflow-x-auto rounded-2xl p-2"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition-colors"
              style={
                active
                  ? {
                      backgroundColor: 'var(--asosiy)',
                      color: '#FFFFFF',
                    }
                  : {
                      color: 'var(--matn)',
                    }
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{t(item.label)}</span>
              {typeof item.badge === 'number' && (
                <span
                  className="rounded-full px-2 py-0.5 text-[11px] font-extrabold"
                  style={
                    active
                      ? { backgroundColor: 'rgba(255,255,255,0.2)', color: '#FFFFFF' }
                      : item.badgeDanger
                        ? { backgroundColor: 'var(--xato-fon)', color: 'var(--xato)' }
                        : { backgroundColor: 'var(--fon)', color: 'var(--matn-ikkinchi)' }
                  }
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {toast && (
        <div
          className="flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-semibold"
          style={{
            backgroundColor: 'var(--muvaffaqiyat-fon)',
            borderColor: 'var(--muvaffaqiyat-chegara)',
            color: 'var(--muvaffaqiyat)',
          }}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{t(toast)}</span>
        </div>
      )}

      {error && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-sm"
          style={{
            backgroundColor: 'var(--xato-fon)',
            borderColor: 'var(--xato-chegara)',
            color: 'var(--xato)',
          }}
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{t(error)}</span>
          </div>
          <button
            type="button"
            onClick={() => void loadAll(true)}
            className="btn-secondary min-h-[36px] cursor-pointer rounded-xl px-3 text-xs font-semibold"
          >
            {t('Qayta urinish')}
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="surface-card h-[126px] animate-pulse rounded-2xl"
              style={{ backgroundColor: 'var(--skelet)' }}
            />
          ))}
        </div>
      ) : (
        <>
          {section === 'overview' && (
            <AdminOverviewTab
              stats={stats}
              examSettings={examSettings}
              onNavigate={setSection}
              onOpenNewQuestion={openNewQuestionModal}
            />
          )}

          {section === 'questions' && (
            <AdminQuestionsTab
              questions={questions}
              categories={categories}
              onAddQuestion={openNewQuestionModal}
              onEditQuestion={openEditQuestionModal}
              onDeleteQuestion={handleDeleteQuestion}
            />
          )}

          {section === 'categories' && (
            <AdminCategoriesTab
              categories={categories}
              questionCounts={questionCountsByCategory}
              onSaveCategory={handleSaveCategory}
              onDeleteCategory={handleDeleteCategory}
            />
          )}

          {section === 'import' && (
            <AdminImportTab
              existingQuestions={questions}
              categories={categories}
              onCommitImport={handleBulkImport}
            />
          )}

          {section === 'reports' && (
            <AdminReportsTab
              reports={reports}
              onEditReportedQuestion={openEditFromReport}
              onUpdateStatus={handleUpdateReportStatus}
            />
          )}

          {section === 'settings' && (
            <AdminSettingsTab
              settings={examSettings}
              totalQuestions={questions.length}
              onSaveSettings={handleSaveExamSettings}
            />
          )}
        </>
      )}

      <AdminQuestionFormModal
        open={questionModalOpen}
        question={editingQuestion}
        categories={categories}
        reportContext={reportContext}
        onClose={() => {
          setQuestionModalOpen(false);
          setEditingQuestion(null);
          setReportContext(null);
        }}
        onSave={handleSaveQuestion}
      />
    </main>
  );
}
