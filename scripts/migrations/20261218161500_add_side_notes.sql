-- Migration: 20261218161500_add_side_notes.sql
-- Description: Separate side_notes table for side expenses, side incomes, and
--              quick financial notes, isolated from the main expense-only ledger.

-- ============================================================================
-- 1. TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.side_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entry_type TEXT NOT NULL DEFAULT 'note' CHECK (entry_type IN ('note', 'expense', 'income')),
  amount NUMERIC(12, 2) CHECK (amount IS NULL OR amount > 0),
  title TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  is_settled BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_side_notes_user_date
  ON public.side_notes (user_id, entry_date DESC, created_at DESC);

-- ============================================================================
-- 2. ROW LEVEL SECURITY (RLS) & PRIVILEGES
-- ============================================================================
ALTER TABLE public.side_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own side notes"
  ON public.side_notes FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own side notes"
  ON public.side_notes FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own side notes"
  ON public.side_notes FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own side notes"
  ON public.side_notes FOR DELETE
  USING (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.side_notes TO authenticated;

-- ============================================================================
-- 3. TRIGGER
-- ============================================================================
CREATE TRIGGER trg_side_notes_updated_at
  BEFORE UPDATE ON public.side_notes
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
