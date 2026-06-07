-- Phase 10 security hardening from Supabase advisors.
-- `handle_new_user()` is a trigger helper and should not be callable by public
-- API roles as an RPC endpoint.

do $$
begin
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'handle_new_user'
      and p.pronargs = 0
  ) then
    revoke execute on function public.handle_new_user() from anon;
    revoke execute on function public.handle_new_user() from authenticated;
  end if;
end $$;

-- Optional companion trigger helper used by notification settings bootstrap.
-- This may not exist on every environment, so guard it.
do $$
begin
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'handle_new_profile_notifications'
      and p.pronargs = 0
  ) then
    revoke execute on function public.handle_new_profile_notifications() from anon;
    revoke execute on function public.handle_new_profile_notifications() from authenticated;
  end if;
end $$;
