-- =============================================================
-- Verify Row Level Security is enabled on ALL public tables
-- Run this in the Supabase SQL Editor
-- =============================================================

-- 1. List all tables and their RLS status
SELECT
  schemaname,
  tablename,
  rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;

-- Expected: ALL tables should have rls_enabled = true

-- 2. List all RLS policies
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual::text AS using_expression,
  with_check::text AS check_expression
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- Expected: Each table should have at least:
--   - A SELECT policy with: auth.uid() = user_id
--   - An INSERT policy with: auth.uid() = user_id
--   - An UPDATE policy with: auth.uid() = user_id
--   - A DELETE policy with: auth.uid() = user_id (or soft-delete)

-- 3. Find tables WITHOUT any RLS policies (CRITICAL)
SELECT t.tablename
FROM pg_tables t
LEFT JOIN pg_policies p ON t.tablename = p.tablename AND t.schemaname = p.schemaname
WHERE t.schemaname = 'public'
  AND p.policyname IS NULL
ORDER BY t.tablename;

-- If this returns any rows, those tables have NO security policies!
