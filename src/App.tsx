import { useCallback, useEffect, useState } from 'react';
import {
  IndianRupee,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Moon,
  Plus,
  StickyNote,
  Sun,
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
import { useTheme } from './features/theme/useTheme';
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
  const { theme, toggleTheme } = useTheme();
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
      <div className="flex min-h-screen items-center justify-center bg-zinc-50 text-sm text-zinc-500 dark:bg-zinc-950 dark:text-zinc-400">
        Loading...
      </div>
    );
  }

  if (!user) {
    return <AuthPage theme={theme} onToggleTheme={toggleTheme} />;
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

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'history', label: 'History', icon: ListOrdered },
    { id: 'side-notes', label: 'Side Notes', icon: StickyNote },
  ] as const;

  return (
    <div className="min-h-screen bg-zinc-50 pb-28 dark:bg-zinc-950 sm:pb-12">
      {/* Minimal Top Header */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/80 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/80">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
              <IndianRupee size={16} />
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                SpendLog
              </h1>
              <p className="hidden text-[11px] text-zinc-400 dark:text-zinc-500 sm:block">
                {user.email}
              </p>
            </div>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav className="hidden items-center gap-1 rounded-xl bg-zinc-100/90 p-1 dark:bg-zinc-900 sm:flex">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  activeTab === id
                    ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
                }`}
              >
                <Icon size={14} />
                {label}
              </button>
            ))}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl border border-zinc-200 bg-white p-2 text-zinc-600 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>

            <button
              type="button"
              onClick={() => setCategoryManagerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-2.5 py-2 text-xs font-medium text-zinc-700 transition hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
              title="Manage Categories"
            >
              <Tags size={15} />
              <span className="hidden md:inline">Categories</span>
            </button>

            <button
              type="button"
              onClick={openNewExpense}
              className="hidden items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 sm:inline-flex"
              title="Quick Add Expense (Shortcut: N)"
            >
              <Plus size={15} />
              Add Expense
              <kbd className="ml-0.5 rounded bg-zinc-700 px-1.5 py-0.5 text-[10px] font-medium text-zinc-200 dark:bg-zinc-300 dark:text-zinc-800">
                N
              </kbd>
            </button>

            <button
              type="button"
              onClick={signOut}
              className="rounded-xl p-2 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:text-zinc-500 dark:hover:bg-zinc-900 dark:hover:text-zinc-200"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {dataLoading ? (
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-12 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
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
        className="fixed bottom-20 right-4 z-40 flex h-13 w-13 items-center justify-center rounded-full bg-zinc-900 text-white shadow-lg transition active:scale-95 dark:bg-zinc-100 dark:text-zinc-900 sm:hidden"
        aria-label="Add Expense"
      >
        <Plus size={24} />
      </button>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-3 border-t border-zinc-200/80 bg-white/90 px-2 py-1.5 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/90 sm:hidden"
      >
        {navItems.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition ${
                active
                  ? 'text-zinc-900 dark:text-zinc-100'
                  : 'text-zinc-400 dark:text-zinc-500'
              }`}
            >
              <Icon size={18} strokeWidth={active ? 2.25 : 1.75} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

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
