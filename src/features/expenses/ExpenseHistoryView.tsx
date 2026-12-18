import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Search, Trash2, X } from 'lucide-react';
import { CategoryIcon } from '../../components/CategoryIcon';
import { formatLedgerDateHeader, getPresetDateBounds, toISODate } from '../../lib/dates';
import { formatCurrency } from '../../lib/format';
import type {
  Category,
  DateRangePreset,
  Expense,
  ExpenseFilters,
} from '../../types/expense';

interface ExpenseHistoryViewProps {
  expenses: Expense[];
  categories: Category[];
  filters: ExpenseFilters;
  onChangeFilters: (next: ExpenseFilters) => void;
  onClearFilters: () => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (id: string) => void;
}

export function ExpenseHistoryView({
  expenses,
  categories,
  filters,
  onChangeFilters,
  onClearFilters,
  onEditExpense,
  onDeleteExpense,
}: ExpenseHistoryViewProps) {
  const [searchInput, setSearchInput] = useState(filters.search);

  // Debounce instant search input (180ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== filters.search) {
        onChangeFilters({ ...filters, search: searchInput });
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [searchInput, filters, onChangeFilters]);

  useEffect(() => {
    setSearchInput(filters.search);
  }, [filters.search]);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const filteredExpenses = useMemo(() => {
    const q = filters.search.trim().toLowerCase();

    let dateBounds: { start: string; end: string } | null = null;
    if (
      filters.datePreset === 'this_week' ||
      filters.datePreset === 'this_month' ||
      filters.datePreset === 'last_month'
    ) {
      dateBounds = getPresetDateBounds(filters.datePreset);
    } else if (filters.datePreset === 'month' && filters.selectedMonth) {
      const [y, m] = filters.selectedMonth.split('-').map(Number);
      if (y && m) {
        dateBounds = {
          start: toISODate(new Date(y, m - 1, 1)),
          end: toISODate(new Date(y, m, 0)),
        };
      }
    } else if (filters.datePreset === 'custom') {
      if (filters.customStart || filters.customEnd) {
        dateBounds = {
          start: filters.customStart || '0000-01-01',
          end: filters.customEnd || '9999-12-31',
        };
      }
    }

    return expenses.filter((exp) => {
      if (filters.categoryIds.length > 0 && !filters.categoryIds.includes(exp.category_id)) {
        return false;
      }

      if (dateBounds) {
        if (exp.expense_date < dateBounds.start || exp.expense_date > dateBounds.end) {
          return false;
        }
      }

      if (q) {
        const catName = categoryMap.get(exp.category_id)?.name.toLowerCase() ?? '';
        const noteText = (exp.note ?? '').toLowerCase();
        const amountText = String(exp.amount);
        if (!noteText.includes(q) && !catName.includes(q) && !amountText.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [expenses, filters, categoryMap]);

  const groupedByDate = useMemo(() => {
    const groups = new Map<string, { date: string; total: number; items: Expense[] }>();
    for (const exp of filteredExpenses) {
      const existing = groups.get(exp.expense_date);
      if (existing) {
        existing.total += exp.amount;
        existing.items.push(exp);
      } else {
        groups.set(exp.expense_date, {
          date: exp.expense_date,
          total: exp.amount,
          items: [exp],
        });
      }
    }
    return Array.from(groups.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [filteredExpenses]);

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses],
  );

  const hasActiveFilters =
    Boolean(filters.search.trim()) ||
    filters.categoryIds.length > 0 ||
    filters.datePreset !== 'all';

  const toggleCategoryFilter = (catId: string) => {
    const next = filters.categoryIds.includes(catId)
      ? filters.categoryIds.filter((id) => id !== catId)
      : [...filters.categoryIds, catId];
    onChangeFilters({ ...filters, categoryIds: next });
  };

  const setDatePreset = (preset: DateRangePreset) => {
    onChangeFilters({
      ...filters,
      datePreset: filters.datePreset === preset ? 'all' : preset,
    });
  };

  const stepSelectedMonth = (delta: number) => {
    const [y, m] = (filters.selectedMonth || new Date().toISOString().slice(0, 7))
      .split('-')
      .map(Number);
    const d = new Date(y, (m || 1) - 1 + delta, 1);
    const next = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    onChangeFilters({ ...filters, selectedMonth: next });
  };

  return (
    <div className="space-y-4">
      {/* Search + Combinable Filter Chips */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
        {/* Instant Search */}
        <div className="relative">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by note, category, or amount..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-9 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Date Range Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Date:
          </span>
          {(
            [
              ['this_week', 'This Week'],
              ['this_month', 'This Month'],
              ['last_month', 'Last Month'],
              ['month', 'Pick Month'],
              ['custom', 'Custom Range'],
            ] as const
          ).map(([preset, label]) => (
            <button
              key={preset}
              type="button"
              onClick={() => setDatePreset(preset)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                filters.datePreset === preset
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {filters.datePreset === 'month' && (
          <div className="flex items-center gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => stepSelectedMonth(-1)}
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
              aria-label="Previous month"
            >
              <ChevronLeft size={14} />
            </button>
            <input
              type="month"
              value={filters.selectedMonth}
              onChange={(e) =>
                e.target.value &&
                onChangeFilters({ ...filters, selectedMonth: e.target.value })
              }
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500"
            />
            <button
              type="button"
              onClick={() => stepSelectedMonth(1)}
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
              aria-label="Next month"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        )}

        {filters.datePreset === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <input
              type="date"
              value={filters.customStart}
              onChange={(e) =>
                onChangeFilters({ ...filters, customStart: e.target.value })
              }
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-500"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={filters.customEnd}
              onChange={(e) =>
                onChangeFilters({ ...filters, customEnd: e.target.value })
              }
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-500"
            />
          </div>
        )}

        {/* Category Multi-Select Chips */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <span className="mr-1 shrink-0 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Category:
          </span>
          {categories.map((cat) => {
            const active = filters.categoryIds.includes(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => toggleCategoryFilter(cat.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${
                  active
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: cat.color }}
                />
                {cat.name}
              </button>
            );
          })}
        </div>

      </div>

      {/* Active Filter Bar */}
      {hasActiveFilters && (
        <div className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-medium text-indigo-950">
          <span className="tabular-nums">
            {filteredExpenses.length}{' '}
            {filteredExpenses.length === 1 ? 'expense' : 'expenses'} • Total:{' '}
            <strong className="font-bold">{formatCurrency(filteredTotal)}</strong>
          </span>
          <button
            type="button"
            onClick={onClearFilters}
            className="rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700 shadow-2xs hover:bg-indigo-100"
          >
            Clear All
          </button>
        </div>
      )}

      {/* Date-Grouped Ledger */}
      {groupedByDate.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <p className="text-sm font-medium text-slate-700">No matching expenses found</p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="mt-2 text-xs font-semibold text-indigo-600 hover:underline"
            >
              Clear all filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByDate.map((group) => (
            <section
              key={group.date}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs"
            >
              {/* Sticky Date Header */}
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-slate-50/95 px-4 py-2.5 backdrop-blur-xs">
                <span className="text-xs font-semibold text-slate-700">
                  {formatLedgerDateHeader(group.date)}
                </span>
                <span className="text-xs font-bold text-slate-900 tabular-nums">
                  {formatCurrency(group.total)}
                </span>
              </div>

              {/* Expense Rows */}
              <div className="divide-y divide-slate-100">
                {group.items.map((exp) => {
                  const cat = categoryMap.get(exp.category_id);
                  return (
                    <div
                      key={exp.id}
                      className="group flex items-center justify-between px-4 py-3 transition hover:bg-slate-50/80"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                          style={{ backgroundColor: `${cat?.color ?? '#64748B'}1F` }}
                        >
                          <CategoryIcon
                            name={cat?.icon ?? 'Tag'}
                            color={cat?.color ?? '#64748B'}
                            size={18}
                          />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {exp.note || cat?.name || 'Expense'}
                          </p>
                          <p className="truncate text-xs text-slate-400">
                            {cat?.name ?? 'Other'}
                          </p>
                        </div>
                      </div>

                      <div className="ml-3 flex shrink-0 items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 tabular-nums">
                          {formatCurrency(exp.amount)}
                        </span>
                        <div className="flex items-center gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => onEditExpense(exp)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                            aria-label="Edit expense"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteExpense(exp.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            aria-label="Delete expense"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
