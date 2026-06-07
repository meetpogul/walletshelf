-- Run in the Supabase SQL editor or with psql after migrations.
-- The first query must return zero rows before a production release.

select
  schemaname,
  tablename
from pg_tables
where schemaname = 'public'
  and rowsecurity = false
order by tablename;

-- Show every public-table policy so ownership predicates can be reviewed.
select
  schemaname,
  tablename,
  policyname,
  roles,
  cmd,
  qual,
  with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- Tables with user-owned data should have a user_id index for RLS lookups.
select
  table_name
from information_schema.columns
where table_schema = 'public'
  and column_name = 'user_id'
  and not exists (
    select 1
    from pg_indexes
    where schemaname = 'public'
      and tablename = information_schema.columns.table_name
      and indexdef ilike '%(user_id)%'
  )
order by table_name;
