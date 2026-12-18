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
    <div className="space-y-6">
      {/* Period Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onPrevMonth}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900"
            aria-label="Previous month"
          >
            <ChevronLeft size={18} />
          </button>
          <h2 className="min-w-44 text-center text-lg font-bold tracking-tight text-slate-900">
            {formatMonthYear(year, monthIndex)}
          </h2>
          <button
            type="button"
            onClick={onNextMonth}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900"
            aria-label="Next month"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <button
          type="button"
          onClick={startEditLimit}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
        >
          <SlidersHorizontal size={14} />
          {monthlyLimit ? 'Edit Limit' : 'Set Monthly Limit'}
        </button>
      </div>

      {/* Inline Monthly Limit Editor */}
      {editingLimit && (
        <form
          onSubmit={handleSaveLimit}
          className="flex flex-wrap items-center gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/50 p-3.5"
        >
          <span className="text-xs font-medium text-slate-700">Monthly Spending Cap (₹):</span>
          <input
            type="text"
            inputMode="decimal"
            value={limitInput}
            onChange={(e) => setLimitInput(sanitizeAmountInput(e.target.value))}
            placeholder="e.g. 25000 (blank to clear)"
            className="w-48 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm tabular-nums outline-none focus:border-indigo-500"
            autoFocus
          />
          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setEditingLimit(false)}
            className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-white"
          >
            Cancel
          </button>
        </form>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {/* Total Spent + Optional Monthly Limit Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Total Spent
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatCurrency(totalSpent)}
          </p>
          {monthlyLimit && monthlyLimit > 0 ? (
            <div className="mt-3">
              <div className="mb-1 flex items-center justify-between text-[11px] text-slate-500">
                <span className={isOverLimit ? 'font-semibold text-red-600' : ''}>
                  {limitProgress.toFixed(0)}% of {formatCurrency(monthlyLimit)}
                </span>
                {isOverLimit && <span className="font-semibold text-red-600">Over limit</span>}
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    isOverLimit
                      ? 'bg-red-500'
                      : limitProgress >= 80
                        ? 'bg-amber-500'
                        : 'bg-indigo-600'
                  }`}
                  style={{ width: `${limitProgress}%` }}
                />
              </div>
            </div>
          ) : (
            <p className="mt-2 text-xs text-slate-400">
              {monthExpenses.length} {monthExpenses.length === 1 ? 'expense' : 'expenses'}
            </p>
          )}
        </div>

        {/* Daily Average */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Daily Average
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {formatCurrency(dailyAverage)}
          </p>
          <p className="mt-2 text-xs text-slate-400">
            Over {effectiveDays} {effectiveDays === 1 ? 'day' : 'days'}
          </p>
        </div>

        {/* Top Category */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Top Category
          </p>
          {topCategory ? (
            <>
              <p className="mt-2 truncate text-xl font-bold tracking-tight text-slate-900">
                {topCategory.name}
              </p>
              <p className="mt-1.5 text-sm font-semibold text-slate-600 tabular-nums">
                {formatCurrency(topCategory.amount)}{' '}
                <span className="font-normal text-slate-400">
                  ({topCategory.percentage.toFixed(0)}%)
                </span>
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm text-slate-400">No spending yet</p>
          )}
        </div>
      </div>

      {/* Empty State vs Breakdown + Recent */}
      {monthExpenses.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <p className="text-base font-semibold text-slate-900">
            No expenses in {formatMonthYear(year, monthIndex)}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Log your first expense in two taps to see your spending velocity.
          </p>
          <button
            type="button"
            onClick={onOpenQuickAdd}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <Plus size={16} />
            Add your first expense
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <DailySpendChart
            year={year}
            monthIndex={monthIndex}
            expenses={expenses}
          />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* Category Breakdown */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-3">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Category Breakdown</h3>
              <span className="text-xs text-slate-400">Click any category to filter</span>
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

              <div className="w-full flex-1 space-y-3">
                {topFive.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectCategoryForHistory(item.id, year, monthIndex)}
                    className="group block w-full rounded-xl p-1.5 text-left transition hover:bg-slate-50"
                  >
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-medium text-slate-800">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        {item.name}
                      </span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(item.amount)}{' '}
                        <span className="font-normal text-slate-400">
                          ({item.percentage.toFixed(0)}%)
                        </span>
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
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
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs lg:col-span-2">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Recent Expenses</h3>
              <button
                type="button"
                onClick={onViewAllHistory}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                View All
                <ArrowRight size={13} />
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {recentFive.map((exp) => {
                const cat = categoryMap.get(exp.category_id);
                return (
                  <div key={exp.id} className="flex items-center justify-between py-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                        style={{ backgroundColor: `${cat?.color ?? '#64748B'}1F` }}
                      >
                        <CategoryIcon
                          name={cat?.icon ?? 'Tag'}
                          color={cat?.color ?? '#64748B'}
                          size={16}
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {exp.note || cat?.name || 'Expense'}
                        </p>
                        <p className="truncate text-xs text-slate-400">
                          {formatLedgerDateHeader(exp.expense_date)}
                        </p>
                      </div>
                    </div>
                    <span className="ml-3 shrink-0 text-sm font-semibold text-slate-900 tabular-nums">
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
