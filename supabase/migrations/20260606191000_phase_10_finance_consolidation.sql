-- Phase 10: consolidate user-facing recurring functionality into Finance.
-- `recurring_rules` remains the internal scheduler table. Loans,
-- subscriptions, and optionally debts keep it synchronized automatically.

-- The original app required an account and amount for every recurring row.
-- Notification-only schedules and reminders do not have either.
alter table public.recurring_rules
  alter column account_id drop not null,
  alter column amount drop not null;

do $$
declare
  constraint_name text;
begin
  for constraint_name in
    select c.conname
    from pg_constraint c
    where c.conrelid = 'public.recurring_rules'::regclass
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) like '%frequency%'
  loop
    execute format(
      'alter table public.recurring_rules drop constraint %I',
      constraint_name
    );
  end loop;

  alter table public.recurring_rules
    add constraint recurring_rules_frequency_check
    check (
      frequency in (
        'daily',
        'weekly',
        'biweekly',
        'monthly',
        'quarterly',
        'yearly',
        'custom'
      )
    );
end $$;

alter table public.recurring_rules
  drop constraint if exists recurring_rules_variable_auto_post_check;

alter table public.recurring_rules
  add constraint recurring_rules_variable_auto_post_check
  check (amount_type <> 'variable' or ledger_action <> 'auto_post');

alter table public.loans
  add column if not exists ledger_action text not null default 'manual_approval'
    check (ledger_action in ('auto_post', 'manual_approval'));

alter table public.loan_prepayments
  add column if not exists is_deleted boolean not null default false,
  add column if not exists deleted_at timestamptz;

alter table public.debts
  add column if not exists account_id uuid references public.accounts(id) on delete set null,
  add column if not exists opening_date date not null default current_date,
  add column if not exists repayment_enabled boolean not null default false,
  add column if not exists repayment_frequency text not null default 'monthly'
    check (repayment_frequency in ('weekly', 'monthly', 'custom')),
  add column if not exists repayment_amount numeric(14, 2),
  add column if not exists repayment_start_date date,
  add column if not exists repayment_interval_days integer
    check (repayment_interval_days is null or repayment_interval_days > 0),
  add column if not exists ledger_action text not null default 'manual_approval'
    check (ledger_action = 'manual_approval');

alter table public.subscriptions
  add column if not exists ledger_action text not null default 'manual_approval'
    check (ledger_action in ('auto_post', 'manual_approval')),
  add column if not exists custom_interval_days integer
    check (custom_interval_days is null or custom_interval_days > 0),
  add column if not exists trial_notified_at timestamptz;

do $$
declare
  constraint_name text;
begin
  for constraint_name in
    select c.conname
    from pg_constraint c
    where c.conrelid = 'public.subscriptions'::regclass
      and c.contype = 'c'
      and pg_get_constraintdef(c.oid) like '%billing_cycle%'
  loop
    execute format(
      'alter table public.subscriptions drop constraint %I',
      constraint_name
    );
  end loop;

  alter table public.subscriptions
    add constraint subscriptions_billing_cycle_check
    check (billing_cycle in ('weekly', 'monthly', 'quarterly', 'yearly', 'custom'));
end $$;

-- Keep one internal schedule attached to each Finance entity. These are
-- BEFORE triggers so the generated rule id is written into the entity row in
-- the same database transaction.
create or replace function public.sync_loan_schedule()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  rule_id uuid;
begin
  if new.recurring_rule_id is null then
    insert into public.recurring_rules (
      user_id,
      account_id,
      category_id,
      type,
      amount,
      note,
      frequency,
      start_date,
      next_due_date,
      end_date,
      is_active,
      schedule_kind,
      name,
      amount_type,
      ledger_action,
      linked_entity_type,
      linked_entity_id,
      is_deleted,
      deleted_at
    )
    values (
      new.user_id,
      new.account_id,
      null,
      'expense',
      new.emi_amount,
      new.notes,
      'monthly',
      new.start_date,
      new.next_emi_date,
      new.end_date,
      new.is_active and coalesce(new.status, 'active') = 'active',
      'loan',
      new.name,
      'fixed',
      new.ledger_action,
      'loan',
      new.id,
      coalesce(new.is_deleted, false),
      new.deleted_at
    )
    returning id into rule_id;

    new.recurring_rule_id := rule_id;
  else
    update public.recurring_rules
    set
      account_id = new.account_id,
      amount = new.emi_amount,
      note = new.notes,
      start_date = new.start_date,
      next_due_date = new.next_emi_date,
      end_date = new.end_date,
      is_active = new.is_active
        and coalesce(new.status, 'active') = 'active'
        and not coalesce(new.is_deleted, false),
      schedule_kind = 'loan',
      name = new.name,
      amount_type = 'fixed',
      ledger_action = new.ledger_action,
      linked_entity_type = 'loan',
      linked_entity_id = new.id,
      is_deleted = coalesce(new.is_deleted, false),
      deleted_at = new.deleted_at
    where id = new.recurring_rule_id;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_sync_loan_schedule on public.loans;
create trigger trg_sync_loan_schedule
before insert or update of
  account_id,
  emi_amount,
  first_emi_date,
  next_emi_date,
  end_date,
  is_active,
  status,
  is_deleted,
  deleted_at,
  ledger_action,
  name,
  notes
on public.loans
for each row execute function public.sync_loan_schedule();

create or replace function public.sync_subscription_schedule()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  rule_id uuid;
begin
  if new.recurring_rule_id is null then
    insert into public.recurring_rules (
      user_id,
      account_id,
      category_id,
      type,
      amount,
      note,
      frequency,
      custom_interval_days,
      start_date,
      next_due_date,
      is_active,
      schedule_kind,
      name,
      amount_type,
      ledger_action,
      linked_entity_type,
      linked_entity_id,
      is_deleted,
      deleted_at
    )
    values (
      new.user_id,
      new.account_id,
      new.category_id,
      'expense',
      new.amount,
      new.notes,
      case
        when new.billing_cycle in ('weekly', 'monthly', 'quarterly', 'yearly')
          then new.billing_cycle
        else 'custom'
      end,
      new.custom_interval_days,
      coalesce(new.trial_end_date, new.next_renewal_date),
      new.next_renewal_date,
      new.is_active and coalesce(new.status, 'active') = 'active',
      'subscription',
      new.name,
      'fixed',
      new.ledger_action,
      'subscription',
      new.id,
      coalesce(new.is_deleted, false),
      new.deleted_at
    )
    returning id into rule_id;

    new.recurring_rule_id := rule_id;
  else
    update public.recurring_rules
    set
      account_id = new.account_id,
      category_id = new.category_id,
      amount = new.amount,
      note = new.notes,
      frequency = case
        when new.billing_cycle in ('weekly', 'monthly', 'quarterly', 'yearly')
          then new.billing_cycle
        else 'custom'
      end,
      custom_interval_days = new.custom_interval_days,
      start_date = coalesce(new.trial_end_date, new.next_renewal_date),
      next_due_date = new.next_renewal_date,
      is_active = new.is_active
        and coalesce(new.status, 'active') = 'active'
        and not coalesce(new.is_deleted, false),
      schedule_kind = 'subscription',
      name = new.name,
      amount_type = 'fixed',
      ledger_action = new.ledger_action,
      linked_entity_type = 'subscription',
      linked_entity_id = new.id,
      is_deleted = coalesce(new.is_deleted, false),
      deleted_at = new.deleted_at
    where id = new.recurring_rule_id;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_sync_subscription_schedule on public.subscriptions;
create trigger trg_sync_subscription_schedule
before insert or update of
  account_id,
  category_id,
  amount,
  billing_cycle,
  custom_interval_days,
  next_renewal_date,
  trial_end_date,
  is_active,
  status,
  is_deleted,
  deleted_at,
  ledger_action,
  name,
  notes
on public.subscriptions
for each row execute function public.sync_subscription_schedule();

create or replace function public.sync_debt_schedule()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  rule_id uuid;
begin
  if not new.repayment_enabled then
    if new.recurring_rule_id is not null then
      update public.recurring_rules
      set is_active = false
      where id = new.recurring_rule_id;
    end if;
    return new;
  end if;

  if new.repayment_amount is null or new.repayment_amount <= 0 then
    raise exception 'A recurring debt repayment needs a positive amount';
  end if;

  if new.repayment_start_date is null then
    raise exception 'A recurring debt repayment needs a first due date';
  end if;

  if new.repayment_frequency = 'custom'
    and coalesce(new.repayment_interval_days, 0) <= 0 then
    raise exception 'A custom debt repayment needs a positive interval';
  end if;

  if new.recurring_rule_id is null then
    insert into public.recurring_rules (
      user_id,
      account_id,
      category_id,
      type,
      amount,
      note,
      frequency,
      custom_interval_days,
      start_date,
      next_due_date,
      is_active,
      schedule_kind,
      name,
      amount_type,
      ledger_action,
      linked_entity_type,
      linked_entity_id,
      is_deleted,
      deleted_at
    )
    values (
      new.user_id,
      new.account_id,
      null,
      case when new.type = 'they_owe' then 'income' else 'expense' end,
      new.repayment_amount,
      new.note,
      new.repayment_frequency,
      new.repayment_interval_days,
      new.repayment_start_date,
      new.repayment_start_date,
      coalesce(new.status, 'active') = 'active'
        and not coalesce(new.is_deleted, false),
      'debt',
      new.person_name || ' repayment',
      'fixed',
      'manual_approval',
      'debt',
      new.id,
      coalesce(new.is_deleted, false),
      new.deleted_at
    )
    returning id into rule_id;

    new.recurring_rule_id := rule_id;
  else
    update public.recurring_rules
    set
      account_id = new.account_id,
      type = case when new.type = 'they_owe' then 'income' else 'expense' end,
      amount = new.repayment_amount,
      note = new.note,
      frequency = new.repayment_frequency,
      custom_interval_days = new.repayment_interval_days,
      start_date = new.repayment_start_date,
      next_due_date = greatest(next_due_date, new.repayment_start_date),
      is_active = coalesce(new.status, 'active') = 'active'
        and not coalesce(new.is_deleted, false),
      schedule_kind = 'debt',
      name = new.person_name || ' repayment',
      amount_type = 'fixed',
      ledger_action = 'manual_approval',
      linked_entity_type = 'debt',
      linked_entity_id = new.id,
      is_deleted = coalesce(new.is_deleted, false),
      deleted_at = new.deleted_at
    where id = new.recurring_rule_id;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_sync_debt_schedule on public.debts;
create trigger trg_sync_debt_schedule
before insert or update of
  account_id,
  repayment_enabled,
  repayment_frequency,
  repayment_amount,
  repayment_start_date,
  repayment_interval_days,
  type,
  status,
  is_deleted,
  deleted_at,
  person_name,
  note
on public.debts
for each row execute function public.sync_debt_schedule();

-- Backfill schedules for pre-Phase-10 rows by touching the relevant columns.
update public.loans
set name = name
where recurring_rule_id is null;

update public.subscriptions
set name = name
where recurring_rule_id is null;

create index if not exists idx_debts_account_id
  on public.debts (account_id)
  where account_id is not null;

create index if not exists idx_debts_repayment_due
  on public.debts (user_id, repayment_start_date)
  where repayment_enabled = true and is_deleted = false;

-- Debt balances are derived from an append-only event stream. A signed
-- balance effect avoids ambiguous repayment math while retaining the
-- user-facing event direction.
alter table public.debt_events
  add column if not exists balance_effect numeric(14, 2) not null default 0,
  add column if not exists is_deleted boolean not null default false,
  add column if not exists deleted_at timestamptz;

update public.debt_events e
set balance_effect = case e.event_type
  when 'i_gave' then e.amount
  when 'they_gave' then -e.amount
  when 'i_repaid' then e.amount
  when 'they_repaid' then -e.amount
  else e.balance_effect
end
where e.balance_effect = 0
  and e.amount > 0;

create or replace view public.debt_account_balances
with (security_invoker = true)
as
select
  d.*,
  coalesce(sum(e.balance_effect) filter (where not e.is_deleted), 0)::numeric(14, 2)
    as net_balance,
  coalesce(sum(e.amount) filter (
    where not e.is_deleted and e.event_type in ('i_gave', 'top_up')
  ), 0)::numeric(14, 2) as event_total_given,
  coalesce(sum(e.amount) filter (
    where not e.is_deleted and e.event_type in ('they_gave', 'they_repaid')
  ), 0)::numeric(14, 2) as event_total_received
from public.debts d
left join public.debt_events e on e.debt_id = d.id
group by d.id;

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
  p_interest_mode text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  debt_id uuid;
  transaction_id uuid;
  transaction_type text;
  event_type text;
  effect numeric(14, 2);
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  if p_amount <= 0 then
    raise exception 'Debt amount must be greater than zero';
  end if;

  if p_account_id is null then
    raise exception 'Opening cash events require an account';
  end if;

  if p_type = 'they_owe' then
    event_type := 'i_gave';
    transaction_type := 'expense';
    effect := p_amount;
  elsif p_type = 'i_owe' then
    event_type := 'they_gave';
    transaction_type := 'income';
    effect := -p_amount;
  else
    raise exception 'Invalid debt type';
  end if;

  insert into public.debts (
    user_id,
    person_name,
    amount,
    type,
    note,
    due_date,
    is_settled,
    account_id,
    opening_date,
    repayment_enabled,
    repayment_frequency,
    repayment_amount,
    repayment_start_date,
    repayment_interval_days,
    has_interest,
    interest_rate,
    interest_mode,
    total_given,
    total_received,
    status
  )
  values (
    current_user_id,
    p_person_name,
    p_amount,
    p_type,
    p_note,
    p_due_date,
    false,
    p_account_id,
    p_opening_date,
    p_repayment_enabled,
    p_repayment_frequency,
    p_repayment_amount,
    p_repayment_start_date,
    p_repayment_interval_days,
    p_has_interest,
    p_interest_rate,
    p_interest_mode,
    case when p_type = 'they_owe' then p_amount else 0 end,
    case when p_type = 'i_owe' then p_amount else 0 end,
    'active'
  )
  returning id into debt_id;

  insert into public.transactions (
    user_id,
    account_id,
    category_id,
    type,
    amount,
    note,
    merchant_name,
    date,
    is_recurring,
    debt_id
  )
  values (
    current_user_id,
    p_account_id,
    null,
    transaction_type,
    p_amount,
    p_note,
    p_person_name,
    p_opening_date,
    false,
    debt_id
  )
  returning id into transaction_id;

  update public.accounts
  set balance = balance + case
    when transaction_type = 'income' then p_amount
    else -p_amount
  end
  where id = p_account_id
    and user_id = current_user_id;

  if not found then
    raise exception 'Linked account not found';
  end if;

  insert into public.debt_events (
    debt_id,
    user_id,
    transaction_id,
    event_type,
    amount,
    balance_effect,
    event_date,
    notes
  )
  values (
    debt_id,
    current_user_id,
    transaction_id,
    event_type,
    p_amount,
    effect,
    p_opening_date,
    p_note
  );

  return debt_id;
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
  p_allow_overpayment boolean default false
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  current_balance numeric(14, 2);
  person_name text;
  event_id uuid;
  transaction_id uuid;
  transaction_type text;
  effect numeric(14, 2);
  cash_event boolean;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  if p_amount <= 0 then
    raise exception 'Event amount must be greater than zero';
  end if;

  select
    d.person_name,
    coalesce(sum(e.balance_effect) filter (where not e.is_deleted), 0)
  into person_name, current_balance
  from public.debts d
  left join public.debt_events e on e.debt_id = d.id
  where d.id = p_debt_id
    and d.user_id = current_user_id
    and not coalesce(d.is_deleted, false)
  group by d.id;

  if person_name is null then
    raise exception 'Debt account not found';
  end if;

  if p_event_type = 'settlement'
    and p_amount > abs(current_balance) + 0.01
    and not p_allow_overpayment then
    raise exception 'Settlement exceeds the current outstanding balance';
  end if;

  cash_event := p_event_type in (
    'i_gave',
    'they_gave',
    'i_repaid',
    'they_repaid',
    'top_up'
  );

  effect := case p_event_type
    when 'i_gave' then p_amount
    when 'they_gave' then -p_amount
    when 'i_repaid' then p_amount
    when 'they_repaid' then -p_amount
    when 'top_up' then case when current_balance >= 0 then p_amount else -p_amount end
    when 'interest_accrual' then case when current_balance >= 0 then p_amount else -p_amount end
    when 'settlement' then case when current_balance >= 0 then -p_amount else p_amount end
    when 'adjustment' then case
      when p_reduces_side = 'given_side' then -p_amount
      when p_reduces_side = 'received_side' then p_amount
      else case when current_balance >= 0 then -p_amount else p_amount end
    end
    else null
  end;

  if effect is null then
    raise exception 'Invalid debt event type';
  end if;

  if cash_event then
    if p_account_id is null then
      raise exception 'Cash debt events require an account';
    end if;

    transaction_type := case
      when p_event_type in ('i_gave', 'i_repaid') then 'expense'
      when p_event_type = 'top_up' and current_balance >= 0 then 'expense'
      when p_event_type = 'top_up' then 'income'
      else 'income'
    end;

    insert into public.transactions (
      user_id,
      account_id,
      category_id,
      type,
      amount,
      note,
      merchant_name,
      date,
      is_recurring,
      debt_id
    )
    values (
      current_user_id,
      p_account_id,
      null,
      transaction_type,
      p_amount,
      p_notes,
      person_name,
      p_event_date,
      false,
      p_debt_id
    )
    returning id into transaction_id;

    update public.accounts
    set balance = balance + case
      when transaction_type = 'income' then p_amount
      else -p_amount
    end
    where id = p_account_id
      and user_id = current_user_id;

    if not found then
      raise exception 'Linked account not found';
    end if;
  end if;

  insert into public.debt_events (
    debt_id,
    user_id,
    transaction_id,
    event_type,
    amount,
    balance_effect,
    reduces_side,
    event_date,
    notes
  )
  values (
    p_debt_id,
    current_user_id,
    transaction_id,
    p_event_type,
    p_amount,
    effect,
    p_reduces_side,
    p_event_date,
    p_notes
  )
  returning id into event_id;

  update public.transactions
  set debt_event_id = event_id
  where id = transaction_id;

  update public.debts
  set
    total_given = total_given + case
      when effect > 0 then p_amount
      else 0
    end,
    total_received = total_received + case
      when effect < 0 then p_amount
      else 0
    end,
    is_settled = abs(current_balance + effect) < 0.01,
    status = case
      when abs(current_balance + effect) < 0.01 then 'settled'
      else 'active'
    end,
    settled_at = case
      when abs(current_balance + effect) < 0.01 then now()
      else null
    end
  where id = p_debt_id;

  if abs(current_balance + effect) < 0.01 then
    update public.recurring_rules
    set is_active = false
    where id = (
      select recurring_rule_id
      from public.debts
      where id = p_debt_id
    );
  end if;

  return event_id;
end;
$$;

create index if not exists idx_debt_events_balance
  on public.debt_events (debt_id, event_date, created_at)
  where is_deleted = false;

create or replace function public.log_loan_rate_change()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if old.interest_rate is distinct from new.interest_rate then
    insert into public.loan_rate_history (
      loan_id,
      old_rate,
      new_rate,
      old_emi,
      new_emi,
      changed_at,
      notes
    )
    values (
      new.id,
      old.interest_rate,
      new.interest_rate,
      old.emi_amount,
      new.emi_amount,
      current_date,
      'Interest rate updated'
    );
  end if;

  return new;
end;
$$;

drop trigger if exists trg_log_loan_rate_change on public.loans;
create trigger trg_log_loan_rate_change
after update of interest_rate, emi_amount on public.loans
for each row execute function public.log_loan_rate_change();

drop index if exists public.idx_notifications_event_type_unique;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.notifications'::regclass
      and conname = 'notifications_scheduled_event_type_key'
  ) then
    alter table public.notifications
      add constraint notifications_scheduled_event_type_key
      unique (scheduled_event_id, type);
  end if;
end $$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.transactions'::regclass
      and conname = 'transactions_scheduled_event_id_key'
  ) then
    alter table public.transactions
      add constraint transactions_scheduled_event_id_key
      unique (scheduled_event_id);
  end if;
end $$;

-- Resolve a scheduled occurrence in one database transaction. The row lock
-- and unique transaction source make confirmation safe across devices.
create or replace function public.confirm_scheduled_event(
  p_event_id uuid,
  p_actual_amount numeric,
  p_posted_date date,
  p_note text,
  p_user_id uuid default null
)
returns table (
  result_status text,
  result_transaction_id uuid
)
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_user_id uuid := coalesce((select auth.uid()), p_user_id);
  request_role text := (select auth.role());
  event_row public.scheduled_events%rowtype;
  rule_row public.recurring_rules%rowtype;
  loan_row public.loans%rowtype;
  debt_row public.debts%rowtype;
  subscription_row public.subscriptions%rowtype;
  resolved_amount numeric(14, 2);
  new_transaction_id uuid;
  interest_part numeric(14, 2) := 0;
  principal_part numeric(14, 2) := 0;
  outstanding_after numeric(14, 2);
  debt_effect numeric(14, 2);
  debt_balance numeric(14, 2);
  new_debt_event_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  if (select auth.uid()) is not null
    and p_user_id is not null
    and p_user_id <> (select auth.uid()) then
    raise exception 'Cannot confirm an event for another user';
  end if;

  if (select auth.uid()) is null
    and request_role <> 'service_role' then
    raise exception 'Service role required for delegated confirmation';
  end if;

  select *
  into event_row
  from public.scheduled_events
  where id = p_event_id
    and user_id = current_user_id
  for update;

  if event_row.id is null then
    raise exception 'Scheduled event not found';
  end if;

  if event_row.status not in ('pending', 'overdue', 'rescheduled') then
    return query
      select 'already_actioned'::text, event_row.transaction_id;
    return;
  end if;

  select *
  into rule_row
  from public.recurring_rules
  where id = event_row.recurring_rule_id
    and user_id = current_user_id;

  if rule_row.id is null then
    raise exception 'Schedule not found';
  end if;

  if rule_row.ledger_action = 'none' then
    update public.scheduled_events
    set
      action_note = p_note,
      actual_amount = null,
      posted_date = p_posted_date,
      status = 'confirmed',
      transaction_id = null
    where id = event_row.id;

    update public.notifications
    set is_read = true, read_at = now()
    where scheduled_event_id = event_row.id
      and not is_read;

    return query
      select 'confirmed_without_ledger'::text, null::uuid;
    return;
  end if;

  if rule_row.account_id is null then
    raise exception 'This scheduled event needs a linked account';
  end if;

  if rule_row.linked_entity_type = 'loan' then
    select *
    into loan_row
    from public.loans
    where id = rule_row.linked_entity_id
      and user_id = current_user_id
    for update;

    if loan_row.id is null then
      raise exception 'Linked loan not found';
    end if;
  end if;

  resolved_amount := case
    when rule_row.linked_entity_type = 'loan'
      and loan_row.informal_mode = 'interest_only'
      and event_row.due_date >= loan_row.end_date
      then loan_row.outstanding_amount
    when rule_row.schedule_kind = 'subscription'
      and coalesce(p_actual_amount, 0) > 0 then p_actual_amount
    when rule_row.amount_type = 'fixed' then rule_row.amount
    else p_actual_amount
  end;

  if coalesce(resolved_amount, 0) <= 0 then
    raise exception 'Enter an amount greater than 0 to confirm this event';
  end if;

  if rule_row.linked_entity_type = 'subscription' then
    select *
    into subscription_row
    from public.subscriptions
    where id = rule_row.linked_entity_id
      and user_id = current_user_id
    for update;

    if subscription_row.id is null then
      raise exception 'Linked subscription not found';
    end if;
  end if;

  insert into public.transactions (
    user_id,
    account_id,
    category_id,
    type,
    direction,
    amount,
    note,
    merchant_name,
    date,
    is_recurring,
    recurring_id,
    scheduled_event_id,
    loan_id,
    debt_id,
    subscription_id,
    foreign_amount,
    foreign_currency,
    exchange_rate,
    rate_source,
    is_deleted
  )
  values (
    current_user_id,
    rule_row.account_id,
    rule_row.category_id,
    rule_row.type,
    case when rule_row.type = 'income' then 'credit' else 'debit' end,
    resolved_amount,
    coalesce(p_note, rule_row.note, rule_row.name),
    rule_row.name,
    p_posted_date,
    true,
    rule_row.id,
    event_row.id,
    case when rule_row.linked_entity_type = 'loan'
      then rule_row.linked_entity_id else null end,
    case when rule_row.linked_entity_type = 'debt'
      then rule_row.linked_entity_id else null end,
    case when rule_row.linked_entity_type = 'subscription'
      then rule_row.linked_entity_id else null end,
    subscription_row.foreign_amount,
    subscription_row.foreign_currency,
    case
      when coalesce(subscription_row.foreign_amount, 0) > 0
        then round(resolved_amount / subscription_row.foreign_amount, 4)
      else null
    end,
    case
      when subscription_row.foreign_currency is not null then 'manual'
      else null
    end,
    false
  )
  returning id into new_transaction_id;

  update public.accounts
  set balance = balance + case
    when rule_row.type = 'income' then resolved_amount
    else -resolved_amount
  end
  where id = rule_row.account_id
    and user_id = current_user_id;

  if not found then
    raise exception 'Linked account not found';
  end if;

  if rule_row.linked_entity_type = 'loan' then
    interest_part := case
      when loan_row.informal_mode = 'interest_only'
        and event_row.due_date >= loan_row.end_date then 0
      when loan_row.informal_mode = 'no_interest' then 0
      when loan_row.interest_type = 'flat'
        then round(
          loan_row.principal_amount
          * loan_row.interest_rate
          / 1200,
          2
        )
      else round(
        loan_row.outstanding_amount
        * loan_row.interest_rate
        / 1200,
        2
      )
    end;
    interest_part := least(resolved_amount, greatest(interest_part, 0));
    principal_part := case
      when loan_row.informal_mode = 'interest_only'
        and event_row.due_date < loan_row.end_date
        then 0
      else least(
        loan_row.outstanding_amount,
        greatest(resolved_amount - interest_part, 0)
      )
    end;
    outstanding_after := greatest(
      loan_row.outstanding_amount - principal_part,
      0
    );

    insert into public.loan_payments (
      loan_id,
      user_id,
      transaction_id,
      payment_type,
      payment_date,
      total_amount,
      principal_amount,
      interest_amount,
      extra_amount,
      outstanding_after,
      note
    )
    values (
      loan_row.id,
      current_user_id,
      new_transaction_id,
      case
        when loan_row.informal_mode = 'interest_only'
          and principal_part = 0 then 'interest_only'
        else 'emi'
      end,
      p_posted_date,
      resolved_amount,
      principal_part,
      interest_part,
      0,
      outstanding_after,
      p_note
    );

    if principal_part > 0 then
      insert into public.transaction_splits (
        transaction_id, label, amount, category_id
      )
      values (new_transaction_id, 'Principal', principal_part, null);
    end if;

    if interest_part > 0 then
      insert into public.transaction_splits (
        transaction_id, label, amount, category_id
      )
      values (
        new_transaction_id,
        'Interest',
        interest_part,
        rule_row.category_id
      );
    end if;

    update public.loans
    set
      outstanding_amount = outstanding_after,
      months_paid = months_paid + 1,
      next_emi_date = rule_row.next_due_date,
      is_active = outstanding_after > 0.01,
      status = case
        when outstanding_after <= 0.01 then 'closed'
        else 'active'
      end,
      closed_at = case
        when outstanding_after <= 0.01 then now()
        else null
      end
    where id = loan_row.id;
  elsif rule_row.linked_entity_type = 'debt' then
    select *
    into debt_row
    from public.debts
    where id = rule_row.linked_entity_id
      and user_id = current_user_id
    for update;

    if debt_row.id is null then
      raise exception 'Linked debt account not found';
    end if;

    select coalesce(sum(balance_effect) filter (where not is_deleted), 0)
    into debt_balance
    from public.debt_events
    where debt_id = debt_row.id;

    debt_effect := case
      when debt_row.type = 'they_owe' then -resolved_amount
      else resolved_amount
    end;

    insert into public.debt_events (
      debt_id,
      user_id,
      transaction_id,
      event_type,
      amount,
      balance_effect,
      reduces_side,
      event_date,
      notes
    )
    values (
      debt_row.id,
      current_user_id,
      new_transaction_id,
      case
        when debt_row.type = 'they_owe' then 'they_repaid'
        else 'i_repaid'
      end,
      resolved_amount,
      debt_effect,
      'net',
      p_posted_date,
      p_note
    )
    returning id into new_debt_event_id;

    update public.transactions
    set debt_event_id = new_debt_event_id
    where id = new_transaction_id;

    update public.debts
    set
      total_given = total_given + case
        when debt_effect > 0 then resolved_amount else 0 end,
      total_received = total_received + case
        when debt_effect < 0 then resolved_amount else 0 end,
      is_settled = abs(debt_balance + debt_effect) <= 0.01,
      status = case
        when abs(debt_balance + debt_effect) <= 0.01 then 'settled'
        else 'active'
      end,
      settled_at = case
        when abs(debt_balance + debt_effect) <= 0.01 then now()
        else null
      end
    where id = debt_row.id;
  elsif rule_row.linked_entity_type = 'subscription' then
    update public.subscriptions
    set
      amount = resolved_amount,
      next_renewal_date = rule_row.next_due_date
    where id = rule_row.linked_entity_id
      and user_id = current_user_id;
  end if;

  update public.scheduled_events
  set
    action_note = p_note,
    actual_amount = resolved_amount,
    posted_date = p_posted_date,
    status = case
      when rule_row.ledger_action = 'auto_post' then 'auto_posted'
      else 'confirmed'
    end,
    transaction_id = new_transaction_id
  where id = event_row.id;

  update public.notifications
  set is_read = true, read_at = now()
  where scheduled_event_id = event_row.id
    and not is_read;

  return query
    select 'confirmed'::text, new_transaction_id;
end;
$$;

revoke all on function public.confirm_scheduled_event(
  uuid, numeric, date, text, uuid
) from public, anon;
grant execute on function public.confirm_scheduled_event(
  uuid, numeric, date, text, uuid
) to authenticated;
grant execute on function public.confirm_scheduled_event(
  uuid, numeric, date, text, uuid
) to service_role;

create or replace function public.register_device_token(
  p_fcm_token text,
  p_device_type text,
  p_device_name text default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  token_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  if coalesce(trim(p_fcm_token), '') = '' then
    raise exception 'FCM token is required';
  end if;

  if p_device_type not in ('android', 'ios', 'web') then
    raise exception 'Invalid device type';
  end if;

  update public.device_tokens
  set is_active = false
  where user_id = current_user_id
    and device_type = p_device_type
    and device_name is not distinct from p_device_name
    and fcm_token <> p_fcm_token
    and is_active;

  insert into public.device_tokens (
    user_id,
    fcm_token,
    device_type,
    device_name,
    last_refreshed_at,
    is_active
  )
  values (
    current_user_id,
    p_fcm_token,
    p_device_type,
    p_device_name,
    now(),
    true
  )
  on conflict (user_id, fcm_token)
  do update set
    device_type = excluded.device_type,
    device_name = excluded.device_name,
    last_refreshed_at = excluded.last_refreshed_at,
    is_active = true
  returning id into token_id;

  return token_id;
end;
$$;

revoke all on function public.register_device_token(text, text, text)
from public, anon;
grant execute on function public.register_device_token(text, text, text)
to authenticated;

alter table public.device_tokens
  add column if not exists updated_at timestamptz not null default now();

drop trigger if exists trg_set_updated_at on public.device_tokens;
create trigger trg_set_updated_at
before update on public.device_tokens
for each row execute function public.set_updated_at();

create or replace function public.cancel_subscription(
  p_subscription_id uuid,
  p_adjustment_type text default 'none',
  p_adjustment_amount numeric default null,
  p_account_id uuid default null,
  p_note text default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_user_id uuid := (select auth.uid());
  subscription_row public.subscriptions%rowtype;
  adjustment_transaction_id uuid;
  transaction_type text;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  select *
  into subscription_row
  from public.subscriptions
  where id = p_subscription_id
    and user_id = current_user_id
  for update;

  if subscription_row.id is null then
    raise exception 'Subscription not found';
  end if;

  if p_adjustment_type not in ('none', 'refund', 'fee') then
    raise exception 'Invalid cancellation adjustment';
  end if;

  if p_adjustment_type <> 'none' then
    if p_account_id is null or coalesce(p_adjustment_amount, 0) <= 0 then
      raise exception 'Cancellation adjustment needs an account and amount';
    end if;

    transaction_type := case
      when p_adjustment_type = 'refund' then 'income'
      else 'expense'
    end;

    insert into public.transactions (
      user_id,
      account_id,
      category_id,
      type,
      direction,
      amount,
      note,
      merchant_name,
      date,
      is_recurring,
      recurring_id,
      subscription_id,
      is_deleted
    )
    values (
      current_user_id,
      p_account_id,
      subscription_row.category_id,
      transaction_type,
      case when transaction_type = 'income' then 'credit' else 'debit' end,
      p_adjustment_amount,
      coalesce(p_note, subscription_row.name || ' cancellation'),
      subscription_row.name,
      current_date,
      false,
      null,
      subscription_row.id,
      false
    )
    returning id into adjustment_transaction_id;

    update public.accounts
    set balance = balance + case
      when transaction_type = 'income' then p_adjustment_amount
      else -p_adjustment_amount
    end
    where id = p_account_id
      and user_id = current_user_id;

    if not found then
      raise exception 'Cancellation account not found';
    end if;
  end if;

  update public.subscriptions
  set
    cancelled_at = now(),
    deleted_at = now(),
    is_active = false,
    is_deleted = true,
    status = 'cancelled'
  where id = subscription_row.id;

  return adjustment_transaction_id;
end;
$$;

revoke all on function public.cancel_subscription(
  uuid, text, numeric, uuid, text
) from public, anon;
grant execute on function public.cancel_subscription(
  uuid, text, numeric, uuid, text
) to authenticated;

drop view if exists public.loan_analytics;
create view public.loan_analytics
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
left join public.loan_payments lp on lp.loan_id = l.id
left join public.accounts a on a.id = l.account_id
group by l.id, a.balance;
