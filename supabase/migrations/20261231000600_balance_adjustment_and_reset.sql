-- What the bank shows and what was entered can differ. The difference is kept
-- as an entry of its own: it moves the balance, and is neither earned nor spent.
alter table public.transactions
  add column if not exists is_adjustment boolean not null default false;

create or replace function public.record_adjustment(
  p_id uuid,
  p_account_id uuid,
  p_type text,
  p_amount numeric,
  p_date date
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_type not in ('income', 'expense') then
    raise exception 'An adjustment is money in or money out' using errcode = '22023';
  end if;

  v_id := public.create_transaction(
    p_id, p_account_id, null, p_type, p_amount, p_date,
    'Balance adjustment', null, null, null
  );
  update public.transactions
  set is_adjustment = true
  where id = v_id and not is_adjustment;

  return v_id;
end;
$$;

revoke all on function public.record_adjustment(uuid, uuid, text, numeric, date)
  from public, anon;
grant execute on function public.record_adjustment(uuid, uuid, text, numeric, date)
  to authenticated;

-- A fresh start without losing the sign-in: everything recorded goes, while the
-- accounts (at zero), categories and settings stay.
create or replace function public.reset_my_data()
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

  delete from public.loan_payments where user_id = v_user;
  delete from public.debt_events where user_id = v_user;
  delete from public.notifications where user_id = v_user;
  delete from public.scheduled_events where user_id = v_user;
  delete from public.transactions where user_id = v_user;
  delete from public.loans where user_id = v_user;
  delete from public.debts where user_id = v_user;
  delete from public.subscriptions where user_id = v_user;
  delete from public.recurring_rules where user_id = v_user;
  delete from public.budgets where user_id = v_user;
  delete from public.wishlist where user_id = v_user;
  delete from public.savings_goals where user_id = v_user;
  delete from public.projects where user_id = v_user;
  update public.accounts set balance = 0 where user_id = v_user;
end;
$$;

revoke all on function public.reset_my_data() from public, anon;
grant execute on function public.reset_my_data() to authenticated;
