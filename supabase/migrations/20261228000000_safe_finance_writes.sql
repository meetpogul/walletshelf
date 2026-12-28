-- Loan and debt money changes, made safe to send twice and possible to undo.
--
-- * Every write takes the caller's request id and uses it as the row id, so a
--   replay after a lost reply changes nothing.
-- * A loan payment is one database transaction instead of several requests.
-- * Deleting a ledger entry also takes back its loan payment, debt event or
--   scheduled event.

-- What the loan looked like before the payment, so that it can be restored.
alter table public.loan_payments
  add column if not exists loan_before jsonb;

create or replace function public.record_loan_payment(
  p_id uuid,
  p_loan_id uuid,
  p_payment jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_id uuid := coalesce(p_id, gen_random_uuid());
  v_loan public.loans%rowtype;
  v_account uuid := (p_payment->>'account_id')::uuid;
  v_category uuid := nullif(p_payment->>'category_id', '')::uuid;
  v_total numeric(14, 2) := (p_payment->>'total_amount')::numeric;
  v_date date := (p_payment->>'payment_date')::date;
  v_outstanding numeric(14, 2) := (p_payment->>'outstanding_after')::numeric;
  v_close text := nullif(p_payment->>'close_status', '');
  v_mode text := nullif(p_payment->>'prepayment_mode', '');
  v_tx uuid;
begin
  if v_user is null then
    raise exception 'Authentication required';
  end if;

  select * into v_loan
  from public.loans
  where id = p_loan_id and user_id = v_user
  for update;

  if not found then
    raise exception 'Loan not found' using errcode = 'P0002';
  end if;

  -- The same payment arriving again: it has already been recorded.
  if exists (
    select 1 from public.loan_payments where id = v_id and user_id = v_user
  ) then
    return v_id;
  end if;

  -- The caller worked out the new balance from these figures.
  if v_loan.months_paid <> (p_payment->>'expected_months_paid')::integer
    or abs(
      v_loan.outstanding_amount
      - (p_payment->>'expected_outstanding')::numeric
    ) > 0.01 then
    raise exception
      'This loan changed while you were paying. Check the new balance, then record the payment again.';
  end if;

  if not exists (
    select 1 from public.accounts where id = v_account and user_id = v_user
  ) then
    raise exception 'Choose one of your accounts.';
  end if;

  insert into public.transactions (
    user_id, account_id, category_id, type, amount, date,
    merchant_name, note, loan_id
  )
  values (
    v_user, v_account, v_category, 'expense', v_total, v_date,
    p_payment->>'merchant_name', p_payment->>'note', v_loan.id
  )
  returning id into v_tx;

  perform public.shift_account_balances(array[v_account], array[-v_total]);

  insert into public.loan_payments (
    id, loan_id, user_id, transaction_id, payment_type, payment_date,
    total_amount, principal_amount, interest_amount, extra_amount,
    outstanding_after, note, loan_before
  )
  values (
    v_id, v_loan.id, v_user, v_tx, p_payment->>'payment_type', v_date,
    v_total,
    (p_payment->>'principal_amount')::numeric,
    (p_payment->>'interest_amount')::numeric,
    (p_payment->>'extra_amount')::numeric,
    v_outstanding,
    p_payment->>'note',
    jsonb_build_object(
      'outstanding_amount', v_loan.outstanding_amount,
      'next_emi_date', v_loan.next_emi_date,
      'emi_amount', v_loan.emi_amount,
      'tenure_months', v_loan.tenure_months
    )
  );

  insert into public.transaction_splits (
    transaction_id, label, amount, category_id
  )
  select
    v_tx,
    split.label,
    split.amount,
    nullif(split.category_id, '')::uuid
  from jsonb_to_recordset(coalesce(p_payment->'splits', '[]'::jsonb))
    as split(label text, amount numeric, category_id text)
  where split.amount > 0;

  if v_mode is not null then
    insert into public.loan_prepayments (
      loan_id, transaction_id, amount, prepayment_mode, payment_date, notes
    )
    values (
      v_loan.id,
      v_tx,
      (p_payment->>'principal_amount')::numeric
        + (p_payment->>'extra_amount')::numeric,
      v_mode,
      v_date,
      p_payment->>'note'
    );
  end if;

  update public.loans
  set
    outstanding_amount = case when v_close is null then v_outstanding else 0 end,
    months_paid = months_paid + 1,
    next_emi_date = (p_payment->>'next_emi_date')::date,
    emi_amount = (p_payment->>'emi_amount')::numeric,
    tenure_months = (p_payment->>'tenure_months')::integer,
    status = coalesce(v_close, status),
    is_active = case when v_close is null then is_active else false end,
    closed_at = case when v_close is null then closed_at else v_date end
  where id = v_loan.id;

  return v_id;
end;
$$;

-- Both debt functions gain a request id. Their old bodies stay as they are,
-- renamed, and the new signature skips them when the request was already made.
do $$
begin
  if to_regprocedure(
    'public.apply_debt_account(text,text,numeric,date,uuid,text,date,boolean,text,numeric,date,integer,boolean,numeric,text)'
  ) is null then
    alter function public.create_debt_account(
      text, text, numeric, date, uuid, text, date, boolean, text, numeric,
      date, integer, boolean, numeric, text
    ) rename to apply_debt_account;
  end if;

  if to_regprocedure(
    'public.apply_debt_event(uuid,text,numeric,date,uuid,text,text,boolean)'
  ) is null then
    alter function public.record_debt_event(
      uuid, text, numeric, date, uuid, text, text, boolean
    ) rename to apply_debt_event;
  end if;
end;
$$;

create table if not exists public.applied_requests (
  id uuid primary key,
  user_id uuid not null default auth.uid()
    references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.applied_requests enable row level security;
drop policy if exists "applied_requests: own rows" on public.applied_requests;
create policy "applied_requests: own rows"
on public.applied_requests
for all
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
revoke all on table public.applied_requests from anon;
grant select, insert on table public.applied_requests to authenticated;

-- True the first time an id is seen. A concurrent copy of the same request
-- waits here until the first one commits or rolls back.
create or replace function public.claim_request(p_id uuid)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_id is null then
    return true;
  end if;

  insert into public.applied_requests (id) values (p_id)
  on conflict (id) do nothing;

  return found;
end;
$$;

create or replace function public.create_debt_account(
  p_person_name text,
  p_type text,
  p_amount numeric,
  p_opening_date date,
  p_account_id uuid,
  p_note text,
  p_due_date date,
  p_repayment_enabled boolean,
  p_repayment_frequency text,
  p_repayment_amount numeric,
  p_repayment_start_date date,
  p_repayment_interval_days integer,
  p_has_interest boolean,
  p_interest_rate numeric,
  p_interest_mode text,
  p_request_id uuid default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.claim_request(p_request_id) then
    return null;
  end if;

  return public.apply_debt_account(
    p_person_name, p_type, p_amount, p_opening_date, p_account_id, p_note,
    p_due_date, p_repayment_enabled, p_repayment_frequency,
    p_repayment_amount, p_repayment_start_date, p_repayment_interval_days,
    p_has_interest, p_interest_rate, p_interest_mode
  );
end;
$$;

create or replace function public.record_debt_event(
  p_debt_id uuid,
  p_event_type text,
  p_amount numeric,
  p_event_date date,
  p_account_id uuid,
  p_reduces_side text,
  p_notes text,
  p_allow_overpayment boolean default false,
  p_request_id uuid default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.claim_request(p_request_id) then
    return null;
  end if;

  -- One event at a time per debt, so each sees the balance left by the last.
  perform 1 from public.debts where id = p_debt_id for update;

  return public.apply_debt_event(
    p_debt_id, p_event_type, p_amount, p_event_date, p_account_id,
    p_reduces_side, p_notes, p_allow_overpayment
  );
end;
$$;

-- Takes back whatever a deleted ledger entry had recorded elsewhere.
create or replace function public.reverse_linked_records(
  p_entry public.transactions
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_payment public.loan_payments%rowtype;
  v_latest boolean;
  v_debt_id uuid;
  v_balance numeric(14, 2);
begin
  for v_payment in
    select * from public.loan_payments
    where transaction_id = p_entry.id and deleted_at is null
  loop
    perform 1 from public.loans where id = v_payment.loan_id for update;

    v_latest := not exists (
      select 1 from public.loan_payments
      where loan_id = v_payment.loan_id
        and deleted_at is null
        and id <> v_payment.id
        and created_at > v_payment.created_at
    );

    update public.loans
    set
      outstanding_amount = outstanding_amount + coalesce(
        (v_payment.loan_before->>'outstanding_amount')::numeric
          - v_payment.outstanding_after,
        case
          when v_payment.payment_type = 'interest_only' then 0
          else v_payment.principal_amount + v_payment.extra_amount
        end
      ),
      months_paid = greatest(months_paid - 1, 0),
      next_emi_date = coalesce(
        case when v_latest
          then (v_payment.loan_before->>'next_emi_date')::date end,
        (next_emi_date - interval '1 month')::date
      ),
      emi_amount = coalesce(
        case when v_latest
          then (v_payment.loan_before->>'emi_amount')::numeric end,
        emi_amount
      ),
      tenure_months = coalesce(
        case when v_latest
          then (v_payment.loan_before->>'tenure_months')::integer end,
        tenure_months
      ),
      is_active = case when status = 'active' then is_active else true end,
      status = 'active',
      closed_at = null
    where id = v_payment.loan_id;

    update public.loan_payments set deleted_at = now()
    where id = v_payment.id;
  end loop;

  update public.loan_prepayments
  set is_deleted = true, deleted_at = now()
  where transaction_id = p_entry.id and not is_deleted;

  for v_debt_id in
    update public.debt_events
    set is_deleted = true, deleted_at = now()
    where transaction_id = p_entry.id and not is_deleted
    returning debt_id
  loop
    select coalesce(sum(balance_effect), 0) into v_balance
    from public.debt_events
    where debt_id = v_debt_id and not is_deleted;

    update public.debts
    set
      total_given = coalesce((
        select sum(amount) from public.debt_events
        where debt_id = v_debt_id and not is_deleted and balance_effect > 0
      ), 0),
      total_received = coalesce((
        select sum(amount) from public.debt_events
        where debt_id = v_debt_id and not is_deleted and balance_effect < 0
      ), 0),
      is_settled = abs(v_balance) < 0.01,
      status = case when abs(v_balance) < 0.01 then 'settled' else 'active' end,
      settled_at = case when abs(v_balance) < 0.01 then now() end,
      -- Deleting the only entry removes the debt it had opened.
      is_deleted = not exists (
        select 1 from public.debt_events
        where debt_id = v_debt_id and not is_deleted
      )
    where id = v_debt_id;
  end loop;

  -- Skipped, not pending: a pending one would be posted again by itself.
  if p_entry.scheduled_event_id is not null then
    update public.scheduled_events
    set
      status = 'skipped',
      transaction_id = null,
      actual_amount = null,
      posted_date = null,
      action_note = 'Entry deleted'
    where id = p_entry.scheduled_event_id;
  end if;
end;
$$;

create or replace function public.delete_transaction(p_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_old public.transactions;
begin
  update public.transactions
  set deleted_at = now()
  where id = p_id and deleted_at is null
  returning * into v_old;

  -- Already deleted (or not the caller's): nothing to reverse.
  if not found then
    return;
  end if;

  perform public.shift_account_balances(
    array[v_old.account_id, v_old.to_account_id],
    array[
      case when v_old.type = 'income' then -v_old.amount else v_old.amount end,
      -v_old.amount
    ]
  );
  perform public.recalculate_savings_goal(v_old.savings_goal_id);
  perform public.reverse_linked_records(v_old);
end;
$$;

-- A new amount would leave the loan or debt disagreeing with the ledger.
create or replace function public.guard_linked_entry()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if (new.amount <> old.amount or new.type <> old.type)
    and (
      exists (
        select 1 from public.loan_payments
        where transaction_id = old.id and deleted_at is null
      )
      or exists (
        select 1 from public.debt_events
        where transaction_id = old.id and not is_deleted
      )
    ) then
    raise exception
      'This entry belongs to a loan or debt. To change the amount, delete it and record the payment again.';
  end if;

  return new;
end;
$$;

drop trigger if exists guard_linked_entry on public.transactions;
create trigger guard_linked_entry
before update of amount, type on public.transactions
for each row execute function public.guard_linked_entry();

revoke all on function public.record_loan_payment(uuid, uuid, jsonb)
  from public, anon;
revoke all on function public.claim_request(uuid) from public, anon;
revoke all on function public.reverse_linked_records(public.transactions)
  from public, anon;
revoke all on function public.create_debt_account(
  text, text, numeric, date, uuid, text, date, boolean, text, numeric, date,
  integer, boolean, numeric, text, uuid
) from public, anon;
revoke all on function public.record_debt_event(
  uuid, text, numeric, date, uuid, text, text, boolean, uuid
) from public, anon;

grant execute on function public.record_loan_payment(uuid, uuid, jsonb)
  to authenticated;
grant execute on function public.claim_request(uuid) to authenticated;
grant execute on function public.reverse_linked_records(public.transactions)
  to authenticated;
grant execute on function public.create_debt_account(
  text, text, numeric, date, uuid, text, date, boolean, text, numeric, date,
  integer, boolean, numeric, text, uuid
) to authenticated;
grant execute on function public.record_debt_event(
  uuid, text, numeric, date, uuid, text, text, boolean, uuid
) to authenticated;

-- Payments that were undone must not count towards the totals.
create or replace view public.loan_analytics
with (security_invoker = true)
as
select
  l.*,
  greatest(l.tenure_months - l.months_paid, 0) as months_remaining,
  (l.emi_amount * l.tenure_months)::numeric(14, 2) as total_payable,
  greatest(
    (l.emi_amount * l.tenure_months) - l.principal_amount,
    0
  )::numeric(14, 2) as total_interest,
  coalesce(sum(lp.total_amount) filter (where lp.deleted_at is null), 0)
    ::numeric(14, 2) as total_paid_so_far,
  coalesce(sum(lp.principal_amount) filter (where lp.deleted_at is null), 0)
    ::numeric(14, 2) as principal_paid,
  coalesce(sum(lp.interest_amount) filter (where lp.deleted_at is null), 0)
    ::numeric(14, 2) as interest_paid,
  coalesce(sum(lp.extra_amount) filter (where lp.deleted_at is null), 0)
    ::numeric(14, 2) as extra_paid,
  case
    when l.emi_amount > 0
      then ceil(l.outstanding_amount / l.emi_amount)::integer
    else null
  end as estimated_months_to_finish,
  case
    when l.emi_amount > 0 then (
      current_date
      + (
        ceil(l.outstanding_amount / l.emi_amount)::integer
        * interval '1 month'
      )
    )::date
    else null
  end as projected_finish_date,
  case
    when l.principal_amount > 0 then
      greatest(
        least(
          ((l.principal_amount - l.outstanding_amount) / l.principal_amount)
            * 100,
          100
        ),
        0
      )
    else 0
  end::numeric(8, 2) as percent_paid,
  (
    l.low_balance_threshold is not null
    and a.balance < l.low_balance_threshold
  ) as low_balance_alert,
  a.balance as linked_account_balance
from public.loans l
left join public.loan_payments lp
  on lp.loan_id = l.id and lp.deleted_at is null
left join public.accounts a on a.id = l.account_id
group by l.id, a.balance;

notify pgrst, 'reload schema';
