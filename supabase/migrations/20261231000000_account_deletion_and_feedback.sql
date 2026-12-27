-- Lets a person remove their own account, and send a short message about the app.

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;

  -- These two stop their bank account from being removed, so they go first.
  delete from public.transactions where user_id = v_user;
  delete from public.recurring_rules where user_id = v_user;

  -- Everything else follows the profile, which follows the sign-in.
  delete from auth.users where id = v_user;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid()
    references public.profiles (id) on delete cascade,
  message text not null check (char_length(btrim(message)) between 1 and 2000),
  created_at timestamptz not null default now()
);

alter table public.feedback enable row level security;

-- Insert only: messages are read by the owner in the Supabase dashboard.
drop policy if exists "send own feedback" on public.feedback;
create policy "send own feedback" on public.feedback
  for insert to authenticated
  with check (user_id = auth.uid());

revoke all on public.feedback from anon, authenticated;
grant insert on public.feedback to authenticated;
