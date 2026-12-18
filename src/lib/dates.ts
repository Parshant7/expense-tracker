/**
 * Formats a local Date object into YYYY-MM-DD without UTC timezone drift.
 */
export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayISO(): string {
  return toISODate(new Date());
}

export function getYesterdayISO(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return toISODate(d);
}

/**
 * Parses a YYYY-MM-DD string as a local Date at midnight to avoid off-by-one UTC shifts.
 */
export function parseLocalDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function formatMonthYear(year: number, monthIndex: number): string {
  return new Date(year, monthIndex, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
}

/**
 * Formats an expense date into sticky ledger headers: "Today", "Yesterday", or "15 Dec 2026".
 */
export function formatLedgerDateHeader(isoDate: string): string {
  const today = getTodayISO();
  const yesterday = getYesterdayISO();
  if (isoDate === today) return 'Today';
  if (isoDate === yesterday) return 'Yesterday';

  return parseLocalDate(isoDate).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Returns the number of elapsed days for the current month, or total days for past/future months.
 */
export function getEffectiveDaysInMonth(year: number, monthIndex: number): number {
  const now = new Date();
  const totalDays = new Date(year, monthIndex + 1, 0).getDate();

  if (year === now.getFullYear() && monthIndex === now.getMonth()) {
    return Math.max(1, now.getDate());
  }
  return totalDays;
}

/**
 * Computes inclusive [start, end] YYYY-MM-DD bounds for a given date filter preset.
 */
export function getPresetDateBounds(
  preset: 'this_week' | 'this_month' | 'last_month',
): { start: string; end: string } {
  const now = new Date();
  if (preset === 'this_week') {
    const day = now.getDay(); // 0 (Sun) - 6 (Sat)
    const diffToMonday = day === 0 ? -6 : 1 - day;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diffToMonday);
    return { start: toISODate(monday), end: toISODate(now) };
  }
  if (preset === 'this_month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { start: toISODate(start), end: toISODate(end) };
  }
  // last_month
  const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const end = new Date(now.getFullYear(), now.getMonth(), 0);
  return { start: toISODate(start), end: toISODate(end) };
}
