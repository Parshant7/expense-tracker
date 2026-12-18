import { useCallback, useEffect, useState } from 'react';
import {
  IndianRupee,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Plus,
  StickyNote,
  Tags,
} from 'lucide-react';
import { ToastContainer, type ToastItem } from './components/Toast';
import { AuthProvider, useAuth } from './features/auth/AuthContext';
import { AuthPage } from './features/auth/AuthPage';
import { CategoryManagerModal } from './features/categories/CategoryManagerModal';
import { DashboardView } from './features/dashboard/DashboardView';
import { ExpenseHistoryView } from './features/expenses/ExpenseHistoryView';
import { QuickAddModal } from './features/expenses/QuickAddModal';
import { useExpenseData } from './features/expenses/useExpenseData';
import { SideNotesView } from './features/side-notes/SideNotesView';
import { useSideNotes } from './features/side-notes/useSideNotes';
import { toISODate } from './lib/dates';
import type { Expense, ExpenseFilters } from './types/expense';

const INITIAL_FILTERS: ExpenseFilters = {
  search: '',
  categoryIds: [],
  datePreset: 'all',
  selectedMonth: new Date().toISOString().slice(0, 7),
  customStart: '',
  customEnd: '',
};

function ExpenseTrackerShell() {
  const { user, loading: authLoading, signOut } = useAuth();
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, variant: 'success' | 'error' = 'success') => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { id, message, variant }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const {
    profile,
    categories,
    expenses,
    loading: dataLoading,
    addExpense,
    updateExpense,
    deleteExpense,
    updateMonthlyLimit,
    createCategory,
    updateCategory,
    reorderCategories,
    deleteCategoryWithReassign,
  } = useExpenseData(user?.id, notify);

  const {
    sections: noteSections,
    loading: sideNotesLoading,
    createSection: createNoteSection,
    renameSection: renameNoteSection,
    updateSectionContent: updateNoteSectionContent,
    deleteSection: deleteNoteSection,
  } = useSideNotes(user?.id, notify);

  const now = new Date();
  const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'side-notes'>('overview');
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [filters, setFilters] = useState<ExpenseFilters>(INITIAL_FILTERS);

  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [categoryManagerOpen, setCategoryManagerOpen] = useState(false);

  // Global 'N' keyboard shortcut to trigger Quick-Add on desktop
  useEffect(() => {
    if (!user) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if (!isTyping && !e.metaKey && !e.ctrlKey && !e.altKey && (e.key === 'n' || e.key === 'N')) {
        e.preventDefault();
        setEditingExpense(null);
        setQuickAddOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [user]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading...
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const handlePrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedYear((y) => y - 1);
      setSelectedMonth(11);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedYear((y) => y + 1);
      setSelectedMonth(0);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const handleSelectCategoryFromDashboard = (
    categoryId: string,
    year: number,
    monthIndex: number,
  ) => {
    const start = toISODate(new Date(year, monthIndex, 1));
    const end = toISODate(new Date(year, monthIndex + 1, 0));
    setFilters({
      ...INITIAL_FILTERS,
      categoryIds: [categoryId],
      datePreset: 'custom',
      customStart: start,
      customEnd: end,
    });
    setActiveTab('history');
  };

  const openNewExpense = () => {
    setEditingExpense(null);
    setQuickAddOpen(true);
  };

  const openEditExpense = (exp: Expense) => {
    setEditingExpense(exp);
    setQuickAddOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24 sm:pb-10">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-2xs">
              <IndianRupee size={18} />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">SpendLog</h1>
              <p className="hidden text-[11px] text-slate-400 sm:block">{user.email}</p>
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden items-center gap-1 rounded-xl bg-slate-100 p-1 sm:flex">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'overview'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutDashboard size={14} />
              Overview
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'history'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListOrdered size={14} />
              History
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('side-notes')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                activeTab === 'side-notes'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <StickyNote size={14} />
              Side Notes
            </button>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCategoryManagerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              title="Manage Categories"
            >
              <Tags size={15} />
              <span className="hidden md:inline">Categories</span>
            </button>

            <button
              type="button"
              onClick={openNewExpense}
              className="hidden items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-indigo-700 sm:inline-flex"
              title="Quick Add Expense (Shortcut: N)"
            >
              <Plus size={15} />
              Add Expense
              <kbd className="ml-1 rounded bg-indigo-500 px-1.5 py-0.5 text-[10px] font-medium text-indigo-50">
                N
              </kbd>
            </button>

            <button
              type="button"
              onClick={signOut}
              className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>

        {/* Mobile Navigation Tabs */}
        <nav className="grid grid-cols-3 gap-1 border-t border-slate-100 bg-slate-50/80 px-4 py-1.5 sm:hidden">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
              activeTab === 'overview'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600'
            }`}
          >
            <LayoutDashboard size={14} />
            Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
              activeTab === 'history'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600'
            }`}
          >
            <ListOrdered size={14} />
            History
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('side-notes')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition ${
              activeTab === 'side-notes'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600'
            }`}
          >
            <StickyNote size={14} />
            Side Notes
          </button>
        </nav>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {dataLoading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
            Loading your expenses...
          </div>
        ) : activeTab === 'overview' ? (
          <DashboardView
            year={selectedYear}
            monthIndex={selectedMonth}
            onPrevMonth={handlePrevMonth}
            onNextMonth={handleNextMonth}
            expenses={expenses}
            categories={categories}
            monthlyLimit={profile?.monthly_limit ?? null}
            onUpdateMonthlyLimit={updateMonthlyLimit}
            onOpenQuickAdd={openNewExpense}
            onSelectCategoryForHistory={handleSelectCategoryFromDashboard}
            onViewAllHistory={() => setActiveTab('history')}
          />
        ) : activeTab === 'history' ? (
          <ExpenseHistoryView
            expenses={expenses}
            categories={categories}
            filters={filters}
            onChangeFilters={setFilters}
            onClearFilters={() => setFilters(INITIAL_FILTERS)}
            onEditExpense={openEditExpense}
            onDeleteExpense={deleteExpense}
          />
        ) : (
          <SideNotesView
            sections={noteSections}
            loading={sideNotesLoading}
            onCreateSection={createNoteSection}
            onRenameSection={renameNoteSection}
            onUpdateContent={updateNoteSectionContent}
            onDeleteSection={deleteNoteSection}
          />
        )}
      </main>

      {/* Persistent Mobile Floating Action Button */}
      <button
        type="button"
        onClick={openNewExpense}
        className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg transition active:scale-95 sm:hidden"
        aria-label="Add Expense"
      >
        <Plus size={26} />
      </button>

      {/* Quick-Add / Edit Expense Modal */}
      <QuickAddModal
        isOpen={quickAddOpen}
        onClose={() => {
          setQuickAddOpen(false);
          setEditingExpense(null);
        }}
        categories={categories}
        editingExpense={editingExpense}
        onSave={(data, categoryName) => {
          if (editingExpense) {
            updateExpense(editingExpense.id, data);
          } else {
            addExpense(data, categoryName);
          }
        }}
      />

      {/* Category Manager Modal */}
      <CategoryManagerModal
        isOpen={categoryManagerOpen}
        onClose={() => setCategoryManagerOpen(false)}
        categories={categories}
        expenses={expenses}
        onCreate={createCategory}
        onUpdate={updateCategory}
        onReorder={reorderCategories}
        onDelete={deleteCategoryWithReassign}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ExpenseTrackerShell />
    </AuthProvider>
  );
}
