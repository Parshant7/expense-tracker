import { useMemo, useState, type FormEvent } from 'react';
import { ChevronLeft, ChevronRight, Plus, SlidersHorizontal, ArrowRight } from 'lucide-react';
import { CategoryIcon } from '../../components/CategoryIcon';
import {
  formatLedgerDateHeader,
  formatMonthYear,
  getEffectiveDaysInMonth,
} from '../../lib/dates';
import { formatCurrency, sanitizeAmountInput } from '../../lib/format';
import type { Category, Expense } from '../../types/expense';
import { DonutChart, type DonutSlice } from './DonutChart';
import { DailySpendChart } from './DailySpendChart';

interface DashboardViewProps {
  year: number;
  monthIndex: number;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  expenses: Expense[];
  categories: Category[];
  monthlyLimit: number | null;
  onUpdateMonthlyLimit: (limit: number | null) => Promise<void>;
  onOpenQuickAdd: () => void;
  onSelectCategoryForHistory: (categoryId: string, year: number, monthIndex: number) => void;
  onViewAllHistory: () => void;
}

export function DashboardView({
  year,
  monthIndex,
  onPrevMonth,
  onNextMonth,
  expenses,
  categories,
  monthlyLimit,
  onUpdateMonthlyLimit,
  onOpenQuickAdd,
  onSelectCategoryForHistory,
  onViewAllHistory,
}: DashboardViewProps) {
  const [editingLimit, setEditingLimit] = useState(false);
  const [limitInput, setLimitInput] = useState('');

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const monthPrefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}-`;

  const monthExpenses = useMemo(
    () => expenses.filter((e) => e.expense_date.startsWith(monthPrefix)),
    [expenses, monthPrefix],
  );

  const totalSpent = useMemo(
    () => monthExpenses.reduce((sum, e) => sum + e.amount, 0),
    [monthExpenses],
  );

  const effectiveDays = getEffectiveDaysInMonth(year, monthIndex);
  const dailyAverage = totalSpent / effectiveDays;

  const breakdown = useMemo<DonutSlice[]>(() => {
    const totals = new Map<string, number>();
    for (const exp of monthExpenses) {
      totals.set(exp.category_id, (totals.get(exp.category_id) ?? 0) + exp.amount);
    }

    return Array.from(totals.entries())
      .map(([catId, amount]) => {
        const cat = categoryMap.get(catId);
        return {
          id: catId,
          name: cat?.name ?? 'Other',
          color: cat?.color ?? '#64748B',
          amount,
          percentage: totalSpent > 0 ? (amount / totalSpent) * 100 : 0,
        };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [monthExpenses, categoryMap, totalSpent]);

  const topCategory = breakdown[0] ?? null;
  const topFive = breakdown.slice(0, 5);
  const recentFive = monthExpenses.slice(0, 5);

  const limitProgress =
    monthlyLimit && monthlyLimit > 0 ? Math.min(100, (totalSpent / monthlyLimit) * 100) : 0;
  const isOverLimit = Boolean(monthlyLimit && totalSpent > monthlyLimit);

  const startEditLimit = () => {
    setLimitInput(monthlyLimit ? String(monthlyLimit) : '');
    setEditingLimit(true);
  };

  const handleSaveLimit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseFloat(limitInput);
    await onUpdateMonthlyLimit(Number.isFinite(parsed) && parsed > 0 ? parsed : null);
    setEditingLimit(false);
  };

  return (
    <div className="space-y-5">
      {/* Period Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onPrevMonth}
            className="rounded-xl border border-zinc-200/80 bg-white p-2 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            aria-label="Previous month"
          >
            <ChevronLeft size={16} />
          </button>
          <h2 className="min-w-40 text-center text-base font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            {formatMonthYear(year, monthIndex)}
          </h2>
          <button
            type="button"
            onClick={onNextMonth}
            className="rounded-xl border border-zinc-200/80 bg-white p-2 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            aria-label="Next month"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <button
          type="button"
          onClick={startEditLimit}
          className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200/80 bg-white px-3 py-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <SlidersHorizontal size={13} />
          {monthlyLimit ? 'Edit Limit' : 'Set Limit'}
        </button>
      </div>

      {/* Inline Monthly Limit Editor */}
      {editingLimit && (
        <form
          onSubmit={handleSaveLimit}
          className="flex flex-wrap items-center gap-2 rounded-2xl border border-zinc-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <span className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
            Monthly Cap (₹):
          </span>
          <input
            type="text"
            inputMode="decimal"
            value={limitInput}
            onChange={(e) => setLimitInput(sanitizeAmountInput(e.target.value))}
            placeholder="e.g. 25000 (blank to clear)"
            className="w-48 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-sm text-zinc-900 tabular-nums outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100"
            autoFocus
          />
          <button
            type="submit"
            className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setEditingLimit(false)}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            Cancel
          </button>
        </form>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            Total Spent
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums dark:text-zinc-100">
            {formatCurrency(totalSpent)}
          </p>
          {monthlyLimit && monthlyLimit > 0 ? (
            <div className="mt-3">
              <div className="mb-1 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                <span className={isOverLimit ? 'font-semibold text-rose-600 dark:text-rose-400' : ''}>
                  {limitProgress.toFixed(0)}% of {formatCurrency(monthlyLimit)}
                </span>
                {isOverLimit && (
                  <span className="font-semibold text-rose-600 dark:text-rose-400">Over limit</span>
                )}
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    isOverLimit
                      ? 'bg-rose-500'
                      : limitProgress >= 80
                        ? 'bg-amber-500'
                        : 'bg-zinc-900 dark:bg-zinc-100'
                  }`}
                  style={{ width: `${limitProgress}%` }}
                />
              </div>
            </div>
          ) : (
            <p className="mt-2 text-xs text-zinc-400 dark:text-zinc-500">
              {monthExpenses.length} {monthExpenses.length === 1 ? 'expense' : 'expenses'}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            Daily Average
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900 tabular-nums dark:text-zinc-100">
            {formatCurrency(dailyAverage)}
          </p>
          <p className="mt-2 text-xs text-zinc-400 dark:text-zinc-500">
            Over {effectiveDays} {effectiveDays === 1 ? 'day' : 'days'}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-[11px] font-medium uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
            Top Category
          </p>
          {topCategory ? (
            <>
              <p className="mt-2 truncate text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                {topCategory.name}
              </p>
              <p className="mt-1.5 text-sm font-medium text-zinc-600 tabular-nums dark:text-zinc-300">
                {formatCurrency(topCategory.amount)}{' '}
                <span className="font-normal text-zinc-400 dark:text-zinc-500">
                  ({topCategory.percentage.toFixed(0)}%)
                </span>
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-zinc-400 dark:text-zinc-500">No spending yet</p>
          )}
        </div>
      </div>

      {/* Empty State vs Breakdown + Recent */}
      {monthExpenses.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            No expenses in {formatMonthYear(year, monthIndex)}
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Log your first expense in two taps to see your spending velocity.
          </p>
          <button
            type="button"
            onClick={onOpenQuickAdd}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <Plus size={15} />
            Add your first expense
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          <DailySpendChart
            year={year}
            monthIndex={monthIndex}
            expenses={expenses}
          />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-5">
            {/* Category Breakdown */}
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-3">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Category Breakdown
                </h3>
                <span className="text-xs text-zinc-400 dark:text-zinc-500">
                  Tap to filter
                </span>
              </div>

              <div className="flex flex-col items-center gap-6 sm:flex-row">
                <div className="shrink-0">
                  <DonutChart
                    slices={breakdown}
                    total={totalSpent}
                    onSelectSlice={(catId) =>
                      onSelectCategoryForHistory(catId, year, monthIndex)
                    }
                  />
                </div>

                <div className="w-full flex-1 space-y-2.5">
                  {topFive.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectCategoryForHistory(item.id, year, monthIndex)}
                      className="group block w-full rounded-xl p-1.5 text-left transition hover:bg-zinc-50 dark:hover:bg-zinc-800/60"
                    >
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2 font-medium text-zinc-700 dark:text-zinc-200">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          {item.name}
                        </span>
                        <span className="font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                          {formatCurrency(item.amount)}{' '}
                          <span className="font-normal text-zinc-400 dark:text-zinc-500">
                            ({item.percentage.toFixed(0)}%)
                          </span>
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                        <div
                          className="h-full rounded-full transition-all group-hover:opacity-85"
                          style={{
                            width: `${item.percentage}%`,
                            backgroundColor: item.color,
                          }}
                        />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Recent Expenses Widget */}
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Recent Expenses
                </h3>
                <button
                  type="button"
                  onClick={onViewAllHistory}
                  className="inline-flex items-center gap-1 text-xs font-medium text-zinc-500 transition hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                >
                  View All
                  <ArrowRight size={13} />
                </button>
              </div>

              <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {recentFive.map((exp) => {
                  const cat = categoryMap.get(exp.category_id);
                  return (
                    <div key={exp.id} className="flex items-center justify-between py-2.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                          style={{ backgroundColor: `${cat?.color ?? '#64748B'}1F` }}
                        >
                          <CategoryIcon
                            name={cat?.icon ?? 'Tag'}
                            color={cat?.color ?? '#64748B'}
                            size={15}
                          />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            {exp.note || cat?.name || 'Expense'}
                          </p>
                          <p className="truncate text-xs text-zinc-400 dark:text-zinc-500">
                            {formatLedgerDateHeader(exp.expense_date)}
                          </p>
                        </div>
                      </div>
                      <span className="ml-3 shrink-0 text-sm font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                        {formatCurrency(exp.amount)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
