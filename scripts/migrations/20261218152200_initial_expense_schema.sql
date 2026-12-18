-- Migration: 20261218152200_initial_expense_schema.sql
-- Description: Initial schema for expense-only tracker with profiles, categories,
--              expenses, Row Level Security (RLS), default category seeding, and
--              safe category deletion with expense reassignment.

-- ============================================================================
-- 1. EXTENSIONS
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 2. TABLES
-- ============================================================================

-- User preferences (monthly spending cap & last-used payment method)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  monthly_limit NUMERIC(12, 2) CHECK (monthly_limit IS NULL OR monthly_limit > 0),
  last_payment_method TEXT CHECK (
    last_payment_method IS NULL OR last_payment_method IN ('Cash', 'UPI', 'Card', 'Bank')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Expense categories (seeded per user on signup, customizable & archivable)
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  icon TEXT NOT NULL DEFAULT 'Tag',
  color TEXT NOT NULL DEFAULT '#64748B',
  is_archived BOOLEAN NOT NULL DEFAULT FALSE,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, name)
);

-- Expenses (strictly positive amounts, no income/type toggle)
CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  note TEXT,
  payment_method TEXT CHECK (
    payment_method IS NULL OR payment_method IN ('Cash', 'UPI', 'Card', 'Bank')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast monthly dashboard & history queries
CREATE INDEX IF NOT EXISTS idx_expenses_user_date
  ON public.expenses (user_id, expense_date DESC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_expenses_user_category
  ON public.expenses (user_id, category_id);

CREATE INDEX IF NOT EXISTS idx_categories_user_order
  ON public.categories (user_id, is_archived, sort_order);

-- ============================================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Categories policies
CREATE POLICY "Users can view own categories"
  ON public.categories FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own categories"
  ON public.categories FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own categories"
  ON public.categories FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own categories"
  ON public.categories FOR DELETE
  USING (auth.uid() = user_id);

-- Expenses policies
CREATE POLICY "Users can view own expenses"
  ON public.expenses FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own expenses"
  ON public.expenses FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.categories c
      WHERE c.id = category_id AND c.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own expenses"
  ON public.expenses FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.categories c
      WHERE c.id = category_id AND c.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own expenses"
  ON public.expenses FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================================================
-- 4. TRIGGERS & FUNCTIONS
-- ============================================================================

-- Automatically keep updated_at current
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trg_expenses_updated_at
  BEFORE UPDATE ON public.expenses
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Seed default profile and 9 expense categories for every newly registered user
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id)
  VALUES (NEW.id)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.categories (user_id, name, icon, color, is_default, sort_order)
  VALUES
    (NEW.id, 'Food & Dining',     'Utensils',      '#F97316', TRUE, 1),
    (NEW.id, 'Transport',         'Car',           '#3B82F6', TRUE, 2),
    (NEW.id, 'Groceries',         'ShoppingBasket','#10B981', TRUE, 3),
    (NEW.id, 'Bills & Utilities', 'Receipt',       '#EAB308', TRUE, 4),
    (NEW.id, 'Shopping',          'ShoppingBag',   '#EC4899', TRUE, 5),
    (NEW.id, 'Entertainment',     'Film',          '#8B5CF6', TRUE, 6),
    (NEW.id, 'Health',            'HeartPulse',    '#EF4444', TRUE, 7),
    (NEW.id, 'Rent/Housing',      'Home',          '#06B6D4', TRUE, 8),
    (NEW.id, 'Other',             'MoreHorizontal','#64748B', TRUE, 9)
  ON CONFLICT (user_id, name) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Safely delete a category by atomically reassigning its existing expenses
-- to a target category owned by the same user.
CREATE OR REPLACE FUNCTION public.reassign_and_delete_category(
  p_old_category_id UUID,
  p_new_category_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_old_category_id = p_new_category_id THEN
    RAISE EXCEPTION 'Target category must be different from deleted category';
  END IF;

  -- Verify ownership of both categories
  IF NOT EXISTS (
    SELECT 1 FROM public.categories WHERE id = p_old_category_id AND user_id = v_uid
  ) THEN
    RAISE EXCEPTION 'Source category not found';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.categories WHERE id = p_new_category_id AND user_id = v_uid
  ) THEN
    RAISE EXCEPTION 'Target category not found';
  END IF;

  UPDATE public.expenses
  SET category_id = p_new_category_id
  WHERE category_id = p_old_category_id
    AND user_id = v_uid;

  DELETE FROM public.categories
  WHERE id = p_old_category_id
    AND user_id = v_uid;
END;
$$;
