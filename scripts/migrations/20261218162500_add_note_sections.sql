-- Migration: 20261218162500_add_note_sections.sql
-- Description: Add note_sections table so users can organize side notes/amounts
--              into custom purpose-specific sections (e.g., Money Lent, Trips).

-- ============================================================================
-- 1. TABLE & COLUMN
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.note_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) > 0),
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, name)
);

ALTER TABLE public.side_notes
  ADD COLUMN IF NOT EXISTS section_id UUID REFERENCES public.note_sections(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_side_notes_section_date
  ON public.side_notes (section_id, entry_date DESC, created_at DESC);

-- ============================================================================
-- 2. ROW LEVEL SECURITY (RLS) & PRIVILEGES
-- ============================================================================
ALTER TABLE public.note_sections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own note sections"
  ON public.note_sections FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own note sections"
  ON public.note_sections FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own note sections"
  ON public.note_sections FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own note sections"
  ON public.note_sections FOR DELETE
  USING (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.note_sections TO authenticated;

-- ============================================================================
-- 3. TRIGGER
-- ============================================================================
CREATE TRIGGER trg_note_sections_updated_at
  BEFORE UPDATE ON public.note_sections
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
