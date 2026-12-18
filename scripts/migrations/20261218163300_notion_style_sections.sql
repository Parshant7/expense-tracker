-- Migration: 20261218163300_notion_style_sections.sql
-- Description: Add freeform content column to note_sections for Notion-style
--              paragraph notes with inline +/- amounts, and drop is_settled.

-- ============================================================================
-- 1. ALTER TABLES
-- ============================================================================
ALTER TABLE public.note_sections
  ADD COLUMN IF NOT EXISTS content TEXT NOT NULL DEFAULT '';

ALTER TABLE public.side_notes
  DROP COLUMN IF EXISTS is_settled;
