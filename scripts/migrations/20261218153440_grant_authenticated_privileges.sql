-- Migration: 20261218153440_grant_authenticated_privileges.sql
-- Description: Grant required table and function privileges to the authenticated role
--              so RLS policies can be evaluated for signed-in users.

-- ============================================================================
-- 1. SCHEMA & TABLE PRIVILEGES
-- ============================================================================
GRANT USAGE ON SCHEMA public TO authenticated;

GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.expenses TO authenticated;

-- ============================================================================
-- 2. FUNCTION PRIVILEGES
-- ============================================================================
GRANT EXECUTE ON FUNCTION public.reassign_and_delete_category(UUID, UUID) TO authenticated;
