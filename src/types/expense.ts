export interface Profile {
  id: string;
  monthly_limit: number | null;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  icon: string;
  color: string;
  is_archived: boolean;
  is_default: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Expense {
  id: string;
  user_id: string;
  category_id: string;
  amount: number;
  expense_date: string; // YYYY-MM-DD
  note: string | null;
  created_at: string;
  updated_at: string;
}

export type DateRangePreset = 'all' | 'this_week' | 'this_month' | 'last_month' | 'month' | 'custom';

export interface ExpenseFilters {
  search: string;
  categoryIds: string[];
  datePreset: DateRangePreset;
  selectedMonth: string; // YYYY-MM
  customStart: string;
  customEnd: string;
}
