import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Calendar, X } from 'lucide-react';
import { CategoryIcon } from '../../components/CategoryIcon';
import { getTodayISO, getYesterdayISO } from '../../lib/dates';
import { sanitizeAmountInput } from '../../lib/format';
import type { Category, Expense } from '../../types/expense';

interface QuickAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  editingExpense?: Expense | null;
  onSave: (
    data: {
      amount: number;
      category_id: string;
      expense_date: string;
      note: string | null;
    },
    categoryName: string,
  ) => void;
}

export function QuickAddModal({
  isOpen,
  onClose,
  categories,
  editingExpense,
  onSave,
}: QuickAddModalProps) {
  // Respect user-arranged sort_order (custom categories default to sort_order 0)
  const activeCategories = categories
    .filter((c) => !c.is_archived)
    .sort((a, b) => a.sort_order - b.sort_order || Number(a.is_default) - Number(b.is_default));
  const amountRef = useRef<HTMLInputElement>(null);

  const [amountRaw, setAmountRaw] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [expenseDate, setExpenseDate] = useState(getTodayISO());
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    if (editingExpense) {
      setAmountRaw(String(editingExpense.amount));
      setCategoryId(editingExpense.category_id);
      setExpenseDate(editingExpense.expense_date);
      setNote(editingExpense.note ?? '');
    } else {
      setAmountRaw('');
      setCategoryId(activeCategories[0]?.id ?? '');
      setExpenseDate(getTodayISO());
      setNote('');
    }

    // Delay focus slightly so modal mount completes smoothly
    const timer = setTimeout(() => amountRef.current?.focus(), 40);
    return () => clearTimeout(timer);
  }, [isOpen, editingExpense]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const parsedAmount = Number.parseFloat(amountRaw);
  const isValid = Number.isFinite(parsedAmount) && parsedAmount > 0 && Boolean(categoryId);
  const todayISO = getTodayISO();
  const yesterdayISO = getYesterdayISO();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    const selectedCategory = categories.find((c) => c.id === categoryId);
    onClose();
    onSave(
      {
        amount: Math.round(parsedAmount * 100) / 100,
        category_id: categoryId,
        expense_date: expenseDate,
        note: note.trim() ? note.trim() : null,
      },
      selectedCategory?.name ?? 'Expense',
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editingExpense ? 'Edit Expense' : 'Quick Add Expense'}
        className="w-full max-w-lg rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            {editingExpense ? 'Edit Expense' : 'Add Expense'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Amount Input */}
          <div>
            <label htmlFor="expense-amount" className="mb-1.5 block text-xs font-medium text-slate-500">
              Amount
            </label>
            <div className="flex items-center rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500/20">
              <span className="mr-2 text-2xl font-semibold text-slate-400">₹</span>
              <input
                ref={amountRef}
                id="expense-amount"
                type="text"
                inputMode="decimal"
                placeholder="0"
                value={amountRaw}
                onChange={(e) => setAmountRaw(sanitizeAmountInput(e.target.value))}
                className="w-full bg-transparent text-3xl font-bold tracking-tight text-slate-900 tabular-nums outline-none placeholder:text-slate-300"
              />
            </div>
          </div>

          {/* Horizontal Scrollable Category Selector */}
          <div>
            <span className="mb-2 block text-xs font-medium text-slate-500">Category</span>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {activeCategories.map((cat) => {
                const selected = cat.id === categoryId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryId(cat.id)}
                    className={`flex shrink-0 flex-col items-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-medium transition ${
                      selected
                        ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950 ring-1 ring-indigo-600'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-full"
                      style={{ backgroundColor: `${cat.color}1F` }}
                    >
                      <CategoryIcon name={cat.icon} color={cat.color} size={16} />
                    </span>
                    <span className="max-w-20 truncate">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date Picker: Today / Yesterday pills + Calendar */}
          <div>
            <span className="mb-1.5 block text-xs font-medium text-slate-500">Date</span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setExpenseDate(todayISO)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  expenseDate === todayISO
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setExpenseDate(yesterdayISO)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  expenseDate === yesterdayISO
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Yesterday
              </button>
              <label className="relative flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                <Calendar size={14} className="text-slate-500" />
                <input
                  type="date"
                  value={expenseDate}
                  max={todayISO}
                  onChange={(e) => e.target.value && setExpenseDate(e.target.value)}
                  className="bg-transparent text-xs outline-none"
                />
              </label>
            </div>
          </div>

          {/* Note / Title */}
          <div>
            <label htmlFor="expense-note" className="mb-1.5 block text-xs font-medium text-slate-500">
              Note (optional)
            </label>
            <input
              id="expense-note"
              type="text"
              maxLength={120}
              placeholder="e.g., Metro ticket or Swiggy dinner"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <button
            type="submit"
            disabled={!isValid}
            className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            {editingExpense ? 'Save Changes' : 'Save Expense'}
          </button>
        </form>
      </div>
    </div>
  );
}
