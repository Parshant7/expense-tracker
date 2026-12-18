import { formatCurrency } from '../../lib/format';

export interface DonutSlice {
  id: string;
  name: string;
  color: string;
  amount: number;
  percentage: number;
}

interface DonutChartProps {
  slices: DonutSlice[];
  total: number;
  onSelectSlice: (categoryId: string) => void;
}

export function DonutChart({ slices, total, onSelectSlice }: DonutChartProps) {
  const size = 176;
  const strokeWidth = 22;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div className="relative flex items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        role="img"
        aria-label="Category spending breakdown"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          className="stroke-zinc-100 dark:stroke-zinc-800"
          strokeWidth={strokeWidth}
        />
        {slices.map((slice) => {
          const dashLength = total > 0 ? (slice.amount / total) * circumference : 0;
          const dashOffset = -cumulativeOffset;
          cumulativeOffset += dashLength;

          return (
            <circle
              key={slice.id}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={slice.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${Math.max(0, dashLength - 2)} ${circumference}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="butt"
              className="cursor-pointer transition-opacity hover:opacity-80"
              onClick={() => onSelectSlice(slice.id)}
            >
              <title>
                {slice.name}: {formatCurrency(slice.amount)} ({slice.percentage.toFixed(0)}%)
              </title>
            </circle>
          );
        })}
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-[10px] font-medium uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
          Total
        </span>
        <span className="mt-0.5 text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
          {formatCurrency(total)}
        </span>
      </div>
    </div>
  );
}
