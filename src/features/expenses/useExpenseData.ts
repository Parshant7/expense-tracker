import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import type { Category, Expense, Profile } from '../../types/expense';

interface NewExpenseInput {
  amount: number;
  category_id: string;
  expense_date: string;
  note: string | null;
}

interface CategoryInput {
  name: string;
  icon: string;
  color: string;
}

export function useExpenseData(
  userId: string | undefined,
  notify: (message: string, variant?: 'success' | 'error') => void,
) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const [profileRes, categoriesRes, expensesRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
        supabase
          .from('categories')
          .select('*')
          .eq('user_id', userId)
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true }),
        supabase
          .from('expenses')
          .select('*')
          .eq('user_id', userId)
          .order('expense_date', { ascending: false })
          .order('created_at', { ascending: false }),
      ]);

      if (profileRes.error) throw profileRes.error;
      if (categoriesRes.error) throw categoriesRes.error;
      if (expensesRes.error) throw expensesRes.error;

      if (profileRes.data) {
        setProfile(profileRes.data as Profile);
      }
      setCategories((categoriesRes.data ?? []) as Category[]);
      setExpenses(
        ((expensesRes.data ?? []) as Expense[]).map((e) => ({
          ...e,
          amount: Number(e.amount),
        })),
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load expenses', 'error');
    } finally {
      setLoading(false);
    }
  }, [userId, notify]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  /**
   * Inserts an expense optimistically so the UI updates immediately, rolling back on error.
   */
  const addExpense = async (input: NewExpenseInput, categoryName: string) => {
    if (!userId) return;

    const tempId = `temp-${crypto.randomUUID()}`;
    const nowIso = new Date().toISOString();
    const optimistic: Expense = {
      id: tempId,
      user_id: userId,
      category_id: input.category_id,
      amount: input.amount,
      expense_date: input.expense_date,
      note: input.note,
      created_at: nowIso,
      updated_at: nowIso,
    };

    setExpenses((prev) => [optimistic, ...prev]);

    const { data, error } = await supabase
      .from('expenses')
      .insert({
        user_id: userId,
        category_id: input.category_id,
        amount: input.amount,
        expense_date: input.expense_date,
        note: input.note,
      })
      .select()
      .single();

    if (error) {
      setExpenses((prev) => prev.filter((e) => e.id !== tempId));
      notify(`Could not save expense: ${error.message}`, 'error');
      return;
    }

    const saved = { ...(data as Expense), amount: Number((data as Expense).amount) };
    setExpenses((prev) => prev.map((e) => (e.id === tempId ? saved : e)));

    notify(`₹${input.amount.toLocaleString('en-IN')} added to ${categoryName}`);
  };

  const updateExpense = async (id: string, input: NewExpenseInput) => {
    const previous = expenses;
    setExpenses((prev) =>
      prev.map((e) =>
        e.id === id
          ? {
              ...e,
              category_id: input.category_id,
              amount: input.amount,
              expense_date: input.expense_date,
              note: input.note,
              updated_at: new Date().toISOString(),
            }
          : e,
      ),
    );

    const { error } = await supabase
      .from('expenses')
      .update({
        category_id: input.category_id,
        amount: input.amount,
        expense_date: input.expense_date,
        note: input.note,
      })
      .eq('id', id);

    if (error) {
      setExpenses(previous);
      notify(`Failed to update expense: ${error.message}`, 'error');
      return;
    }

    notify('Expense updated');
  };

  const deleteExpense = async (id: string) => {
    const previous = expenses;
    setExpenses((prev) => prev.filter((e) => e.id !== id));

    const { error } = await supabase.from('expenses').delete().eq('id', id);
    if (error) {
      setExpenses(previous);
      notify(`Failed to delete expense: ${error.message}`, 'error');
      return;
    }
    notify('Expense deleted');
  };

  const updateMonthlyLimit = async (limit: number | null) => {
    if (!userId) return;
    const prevProfile = profile;
    setProfile((prev) =>
      prev ? { ...prev, monthly_limit: limit } : null,
    );

    const { data, error } = await supabase
      .from('profiles')
      .upsert({ id: userId, monthly_limit: limit })
      .select()
      .single();

    if (error) {
      setProfile(prevProfile);
      notify(`Failed to update monthly limit: ${error.message}`, 'error');
      return;
    }

    setProfile(data as Profile);
    notify(limit ? `Monthly limit set to ₹${limit.toLocaleString('en-IN')}` : 'Monthly limit cleared');
  };

  const createCategory = async (input: CategoryInput) => {
    if (!userId) return;
    const nextOrder = categories.reduce((max, c) => Math.max(max, c.sort_order), 0) + 1;

    const { data, error } = await supabase
      .from('categories')
      .insert({
        user_id: userId,
        name: input.name.trim(),
        icon: input.icon,
        color: input.color,
        sort_order: nextOrder,
      })
      .select()
      .single();

    if (error) {
      notify(error.message, 'error');
      return;
    }

    setCategories((prev) => [...prev, data as Category]);
    notify(`Category "${input.name.trim()}" created`);
  };

  const updateCategory = async (id: string, input: Partial<CategoryInput> & { is_archived?: boolean }) => {
    const { data, error } = await supabase
      .from('categories')
      .update(input)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      notify(error.message, 'error');
      return;
    }

    setCategories((prev) => prev.map((c) => (c.id === id ? (data as Category) : c)));
    notify('Category updated');
  };

  const reorderCategories = async (orderedIds: string[]) => {
    const prevCategories = categories;
    const orderMap = new Map(orderedIds.map((id, idx) => [id, idx + 1]));

    setCategories((prev) =>
      prev
        .map((c) => ({ ...c, sort_order: orderMap.get(c.id) ?? c.sort_order }))
        .sort((a, b) => a.sort_order - b.sort_order),
    );

    const results = await Promise.all(
      orderedIds.map((id, idx) =>
        supabase.from('categories').update({ sort_order: idx + 1 }).eq('id', id),
      ),
    );

    const failed = results.find((r) => r.error);
    if (failed?.error) {
      setCategories(prevCategories);
      notify(`Failed to reorder categories: ${failed.error.message}`, 'error');
    }
  };

  const deleteCategoryWithReassign = async (oldCategoryId: string, targetCategoryId: string | null) => {
    const hasExpenses = expenses.some((e) => e.category_id === oldCategoryId);

    if (hasExpenses) {
      if (!targetCategoryId) {
        notify('Please choose a category to reassign existing expenses', 'error');
        return;
      }
      const { error } = await supabase.rpc('reassign_and_delete_category', {
        p_old_category_id: oldCategoryId,
        p_new_category_id: targetCategoryId,
      });

      if (error) {
        notify(error.message, 'error');
        return;
      }

      setExpenses((prev) =>
        prev.map((e) =>
          e.category_id === oldCategoryId ? { ...e, category_id: targetCategoryId } : e,
        ),
      );
      setCategories((prev) => prev.filter((c) => c.id !== oldCategoryId));
      notify('Expenses reassigned and category deleted');
      return;
    }

    const { error } = await supabase.from('categories').delete().eq('id', oldCategoryId);
    if (error) {
      notify(error.message, 'error');
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== oldCategoryId));
    notify('Category deleted');
  };

  return {
    profile,
    categories,
    expenses,
    loading,
    addExpense,
    updateExpense,
    deleteExpense,
    updateMonthlyLimit,
    createCategory,
    updateCategory,
    reorderCategories,
    deleteCategoryWithReassign,
  };
}
