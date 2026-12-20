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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editingExpense ? 'Edit Expense' : 'Quick Add Expense'}
        className="w-full max-w-md rounded-t-3xl border border-zinc-200/80 bg-white p-5 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900 sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
            {editingExpense ? 'Edit Expense' : 'Add Expense'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
            aria-label="Close modal"
          >
            <X size={17} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Amount Input */}
          <div>
            <label
              htmlFor="expense-amount"
              className="mb-1.5 block text-xs font-medium text-zinc-500 dark:text-zinc-400"
            >
              Amount
            </label>
            <div className="flex items-center rounded-2xl border border-zinc-200 bg-zinc-50 px-4 py-3 focus-within:border-zinc-400 focus-within:bg-white dark:border-zinc-800 dark:bg-zinc-950 dark:focus-within:border-zinc-600 dark:focus-within:bg-zinc-950">
              <span className="mr-2 text-2xl font-medium text-zinc-400 dark:text-zinc-500">₹</span>
              <input
                ref={amountRef}
                id="expense-amount"
                type="text"
                inputMode="decimal"
                placeholder="0"
                value={amountRaw}
                onChange={(e) => setAmountRaw(sanitizeAmountInput(e.target.value))}
                className="w-full bg-transparent text-3xl font-semibold tracking-tight text-zinc-900 tabular-nums outline-none placeholder:text-zinc-300 dark:text-white dark:placeholder:text-zinc-600"
              />
            </div>
          </div>

          {/* Horizontal Scrollable Category Selector */}
          <div>
            <span className="mb-2 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Category
            </span>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {activeCategories.map((cat) => {
                const selected = cat.id === categoryId;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryId(cat.id)}
                    className={`flex shrink-0 flex-col items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                      selected
                        ? 'border-zinc-900 bg-zinc-100 text-zinc-900 dark:border-zinc-100 dark:bg-zinc-800 dark:text-zinc-100'
                        : 'border-zinc-200/80 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400 dark:hover:bg-zinc-800/60'
                    }`}
                  >
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-full"
                      style={{ backgroundColor: `${cat.color}1F` }}
                    >
                      <CategoryIcon name={cat.icon} color={cat.color} size={15} />
                    </span>
                    <span className="max-w-20 truncate">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date Picker */}
          <div>
            <span className="mb-1.5 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Date
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setExpenseDate(todayISO)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  expenseDate === todayISO
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setExpenseDate(yesterdayISO)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  expenseDate === yesterdayISO
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                }`}
              >
                Yesterday
              </button>
              <label className="relative flex cursor-pointer items-center gap-1.5 rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800">
                <Calendar size={13} className="text-zinc-400" />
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
            <label
              htmlFor="expense-note"
              className="mb-1.5 block text-xs font-medium text-zinc-500 dark:text-zinc-400"
            >
              Note (optional)
            </label>
            <input
              id="expense-note"
              type="text"
              maxLength={120}
              placeholder="e.g., Metro ticket or Swiggy dinner"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50/50 px-3.5 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-zinc-400 focus:bg-white dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-100 dark:focus:border-zinc-600 dark:focus:bg-zinc-950"
            />
          </div>

          <button
            type="submit"
            disabled={!isValid}
            className="w-full rounded-xl bg-zinc-900 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-400 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 dark:disabled:bg-zinc-800 dark:disabled:text-zinc-600"
          >
            {editingExpense ? 'Save Changes' : 'Save Expense'}
          </button>
        </form>
      </div>
    </div>
  );
}
