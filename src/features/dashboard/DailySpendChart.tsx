import { useMemo, useState } from 'react';
import { getPresetDateBounds, toISODate } from '../../lib/dates';
import { formatCurrency } from '../../lib/format';
import type { Expense } from '../../types/expense';

type GraphRange = 'week' | 'month' | 'year' | 'custom';

interface ChartBar {
  key: string;
  label: string;
  tooltip: string;
  amount: number;
  showLabel: boolean;
}

interface DailySpendChartProps {
  year: number;
  monthIndex: number;
  expenses: Expense[];
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Renders a lightweight SVG bar chart of spending across Week, Month, Year, or Custom date range.
 */
export function DailySpendChart({ year, monthIndex, expenses }: DailySpendChartProps) {
  const [range, setRange] = useState<GraphRange>('month');
  const [customStart, setCustomStart] = useState(() =>
    toISODate(new Date(year, monthIndex, 1)),
  );
  const [customEnd, setCustomEnd] = useState(() =>
    toISODate(new Date(year, monthIndex + 1, 0)),
  );

  const bars = useMemo<ChartBar[]>(() => {
    if (range === 'year') {
      const monthTotals = Array.from({ length: 12 }, () => 0);
      const yearPrefix = `${year}-`;
      for (const exp of expenses) {
        if (!exp.expense_date.startsWith(yearPrefix)) continue;
        const m = Number(exp.expense_date.slice(5, 7)) - 1;
        if (m >= 0 && m < 12) monthTotals[m] += exp.amount;
      }
      return MONTH_NAMES.map((name, idx) => ({
        key: `${year}-${idx}`,
        label: name,
        tooltip: `${name} ${year}`,
        amount: monthTotals[idx],
        showLabel: true,
      }));
    }

    let startISO: string;
    let endISO: string;

    if (range === 'week') {
      const bounds = getPresetDateBounds('this_week');
      startISO = bounds.start;
      // Show full 7 days Mon-Sun
      const monday = new Date(`${bounds.start}T00:00:00`);
      const sunday = new Date(monday);
      sunday.setDate(monday.getDate() + 6);
      endISO = toISODate(sunday);
    } else if (range === 'custom') {
      startISO = customStart || toISODate(new Date(year, monthIndex, 1));
      endISO = customEnd || toISODate(new Date(year, monthIndex + 1, 0));
      if (startISO > endISO) [startISO, endISO] = [endISO, startISO];
    } else {
      startISO = toISODate(new Date(year, monthIndex, 1));
      endISO = toISODate(new Date(year, monthIndex + 1, 0));
    }

    const totalsByDate = new Map<string, number>();
    for (const exp of expenses) {
      if (exp.expense_date >= startISO && exp.expense_date <= endISO) {
        totalsByDate.set(
          exp.expense_date,
          (totalsByDate.get(exp.expense_date) ?? 0) + exp.amount,
        );
      }
    }

    const result: ChartBar[] = [];
    const cursor = new Date(`${startISO}T00:00:00`);
    const end = new Date(`${endISO}T00:00:00`);
    const maxDays = 90; // Guard against huge custom ranges
    let count = 0;

    while (cursor <= end && count < maxDays) {
      const iso = toISODate(cursor);
      const dayNum = cursor.getDate();
      const label =
        range === 'week'
          ? cursor.toLocaleDateString('en-US', { weekday: 'short' })
          : String(dayNum);

      result.push({
        key: iso,
        label,
        tooltip: iso,
        amount: totalsByDate.get(iso) ?? 0,
        showLabel:
          range === 'week' ||
          dayNum === 1 ||
          count % Math.max(1, Math.ceil(maxDays / 15)) === 0 ||
          iso === endISO,
      });

      cursor.setDate(cursor.getDate() + 1);
      count += 1;
    }

    return result;
  }, [range, year, monthIndex, expenses, customStart, customEnd]);

  const totalInRange = bars.reduce((sum, b) => sum + b.amount, 0);
  const avgPerBar = bars.length > 0 ? totalInRange / bars.length : 0;
  const peakAmount = Math.max(0, ...bars.map((b) => b.amount));
  const maxAmount = Math.max(1, peakAmount, avgPerBar);

  const chartHeight = 140;
  const chartWidth = 620;
  const barGap = bars.length > 20 ? 4 : 8;
  const barWidth = Math.max(4, (chartWidth - barGap * Math.max(0, bars.length - 1)) / Math.max(1, bars.length));
  const avgY = chartHeight - (avgPerBar / maxAmount) * (chartHeight - 12);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Spending Graph</h3>
          <p className="text-xs text-slate-400">
            Total: {formatCurrency(totalInRange)} • Peak: {formatCurrency(peakAmount)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-slate-100 p-1">
            {(
              [
                ['week', 'Week'],
                ['month', 'Month'],
                ['year', 'Year'],
                ['custom', 'Custom'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRange(key)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  range === key
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {range === 'custom' && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={customStart}
            onChange={(e) => setCustomStart(e.target.value)}
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-500"
          />
          <span className="text-xs text-slate-400">to</span>
          <input
            type="date"
            value={customEnd}
            onChange={(e) => setCustomEnd(e.target.value)}
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-indigo-500"
          />
        </div>
      )}

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight + 22}`}
          className="h-44 w-full min-w-[460px]"
          role="img"
          aria-label="Spending bar chart"
        >
          <line
            x1={0}
            y1={chartHeight}
            x2={chartWidth}
            y2={chartHeight}
            stroke="#E2E8F0"
            strokeWidth={1}
          />

          {avgPerBar > 0 && (
            <line
              x1={0}
              y1={avgY}
              x2={chartWidth}
              y2={avgY}
              stroke="#F59E0B"
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
          )}

          {bars.map((bar, idx) => {
            const barHeight =
              bar.amount > 0 ? Math.max(4, (bar.amount / maxAmount) * (chartHeight - 12)) : 2;
            const x = idx * (barWidth + barGap);
            const y = chartHeight - barHeight;

            return (
              <g key={bar.key}>
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  rx={3}
                  className={
                    bar.amount > 0
                      ? 'fill-indigo-600 transition-opacity hover:opacity-80'
                      : 'fill-slate-100'
                  }
                >
                  <title>
                    {bar.tooltip}: {formatCurrency(bar.amount)}
                  </title>
                </rect>

                {bar.showLabel && (
                  <text
                    x={x + barWidth / 2}
                    y={chartHeight + 15}
                    textAnchor="middle"
                    className="fill-slate-400 text-[10px]"
                  >
                    {bar.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
