import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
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
  const [filtersOpen, setFiltersOpen] = useState(
    () => filters.categoryIds.length > 0 || filters.datePreset !== 'all',
  );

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

  const activeChipCount =
    filters.categoryIds.length + (filters.datePreset !== 'all' ? 1 : 0);

  const hasActiveFilters =
    Boolean(filters.search.trim()) || activeChipCount > 0;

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
      {/* Search + Collapsible Filter Bar */}
      <div className="space-y-3 rounded-2xl border border-zinc-200/80 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search note, category, or amount..."
              className="w-full rounded-xl border border-zinc-200/80 bg-zinc-50/70 py-2 pl-9 pr-8 text-sm text-zinc-900 outline-none transition focus:border-zinc-400 focus:bg-white dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-100 dark:focus:border-zinc-600 dark:focus:bg-zinc-950"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
                aria-label="Clear search"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setFiltersOpen((prev) => !prev)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
              filtersOpen || activeChipCount > 0
                ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                : 'border-zinc-200/80 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
            }`}
          >
            <SlidersHorizontal size={13} />
            Filters
            {activeChipCount > 0 && (
              <span className="rounded-full bg-white/20 px-1.5 text-[10px] font-semibold dark:bg-black/15">
                {activeChipCount}
              </span>
            )}
          </button>
        </div>

        {filtersOpen && (
          <div className="space-y-3 border-t border-zinc-100 pt-3 dark:border-zinc-800">
            {/* Date Range Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Date
              </span>
              {(
                [
                  ['this_week', 'This Week'],
                  ['this_month', 'This Month'],
                  ['last_month', 'Last Month'],
                  ['month', 'Pick Month'],
                  ['custom', 'Custom'],
                ] as const
              ).map(([preset, label]) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDatePreset(preset)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    filters.datePreset === preset
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {filters.datePreset === 'month' && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => stepSelectedMonth(-1)}
                  className="rounded-lg border border-zinc-200 bg-white p-1.5 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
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
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-medium text-zinc-700 outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
                />
                <button
                  type="button"
                  onClick={() => stepSelectedMonth(1)}
                  className="rounded-lg border border-zinc-200 bg-white p-1.5 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  aria-label="Next month"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            )}

            {filters.datePreset === 'custom' && (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  value={filters.customStart}
                  onChange={(e) =>
                    onChangeFilters({ ...filters, customStart: e.target.value })
                  }
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-700 outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
                />
                <span className="text-xs text-zinc-400">to</span>
                <input
                  type="date"
                  value={filters.customEnd}
                  onChange={(e) =>
                    onChangeFilters({ ...filters, customEnd: e.target.value })
                  }
                  className="rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-700 outline-none focus:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200"
                />
              </div>
            )}

            {/* Category Multi-Select Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5">
              <span className="mr-1 shrink-0 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                Category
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
                        ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                        : 'border-zinc-200/80 bg-white text-zinc-600 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800'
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
        )}
      </div>

      {/* Active Filter Bar */}
      {hasActiveFilters && (
        <div className="flex items-center justify-between rounded-xl border border-zinc-200/80 bg-white px-4 py-2.5 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
          <span className="tabular-nums">
            {filteredExpenses.length}{' '}
            {filteredExpenses.length === 1 ? 'expense' : 'expenses'} • Total:{' '}
            <strong className="font-semibold text-zinc-900 dark:text-zinc-100">
              {formatCurrency(filteredTotal)}
            </strong>
          </span>
          <button
            type="button"
            onClick={onClearFilters}
            className="rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
          >
            Clear All
          </button>
        </div>
      )}

      {/* Date-Grouped Ledger */}
      {groupedByDate.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-sm font-medium text-zinc-700 dark:text-zinc-200">
            No matching expenses found
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="mt-2 text-xs font-semibold text-zinc-900 underline-offset-2 hover:underline dark:text-zinc-100"
            >
              Clear all filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          {groupedByDate.map((group) => (
            <section
              key={group.date}
              className="overflow-hidden rounded-2xl border border-zinc-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900"
            >
              {/* Sticky Date Header */}
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-100 bg-zinc-50/90 px-4 py-2 backdrop-blur-xs dark:border-zinc-800/80 dark:bg-zinc-900/95">
                <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  {formatLedgerDateHeader(group.date)}
                </span>
                <span className="text-xs font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
                  {formatCurrency(group.total)}
                </span>
              </div>

              {/* Expense Rows */}
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {group.items.map((exp) => {
                  const cat = categoryMap.get(exp.category_id);
                  return (
                    <div
                      key={exp.id}
                      className="group flex items-center justify-between px-4 py-3 transition hover:bg-zinc-50/80 dark:hover:bg-zinc-800/40"
                    >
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
                          <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                            {exp.note || cat?.name || 'Expense'}
                          </p>
                          <p className="truncate text-xs text-zinc-400 dark:text-zinc-500">
                            {cat?.name ?? 'Other'}
                          </p>
                        </div>
                      </div>

                      <div className="ml-3 flex shrink-0 items-center gap-2">
                        <span className="text-sm font-medium text-zinc-900 tabular-nums dark:text-zinc-100">
                          {formatCurrency(exp.amount)}
                        </span>
                        <div className="flex items-center gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={() => onEditExpense(exp)}
                            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                            aria-label="Edit expense"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteExpense(exp.id)}
                            className="rounded-lg p-1.5 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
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
