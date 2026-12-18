-- Migration: 20261218153638_remove_payment_methods.sql
-- Description: Remove payment_method from expenses and last_payment_method from profiles.

-- ============================================================================
-- 1. DROP COLUMNS
-- ============================================================================
ALTER TABLE public.expenses
  DROP COLUMN IF EXISTS payment_method;

ALTER TABLE public.profiles
  DROP COLUMN IF EXISTS last_payment_method;
