-- Phase 10: unified scheduler, scheduled events, notifications, and source-linked ledger metadata.
-- This migration is intentionally additive so the existing Phase 9 app keeps working.

create extension if not exists "uuid-ossp" with schema extensions;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Recurring rules: preserve the existing transaction `type` column and add
-- Phase 10 scheduler metadata around it.
-- ---------------------------------------------------------------------------
alter table public.recurring_rules
  add column if not exists schedule_kind text not null default 'standard'
    check (schedule_kind in ('standard', 'loan', 'subscription', 'debt', 'notification_only')),
  add column if not exists name text,
  add column if not exists amount_type text not null default 'fixed'
    check (amount_type in ('fixed', 'variable')),
  add column if not exists ledger_action text not null default 'manual_approval'
    check (ledger_action in ('auto_post', 'manual_approval', 'none')),
  add column if not exists custom_interval_days integer
    check (custom_interval_days is null or custom_interval_days > 0),
  add column if not exists linked_entity_type text
    check (linked_entity_type is null or linked_entity_type in ('loan', 'debt', 'subscription', 'recurring_rule')),
  add column if not exists linked_entity_id uuid,
  add column if not exists notification_message text,
  add column if not exists is_deleted boolean not null default false,
  add column if not exists deleted_at timestamptz;

do $$
declare
  frequency_constraint_name text;
begin
  select c.conname
    into frequency_constraint_name
  from pg_constraint c
  where c.conrelid = 'public.recurring_rules'::regclass
    and c.contype = 'c'
    and pg_get_constraintdef(c.oid) like '%frequency%'
  limit 1;

  if frequency_constraint_name is not null then
    execute format(
      'alter table public.recurring_rules drop constraint %I',
      frequency_constraint_name
    );
  end if;

  if not exists (
    select 1
    from pg_constraint c
    where c.conrelid = 'public.recurring_rules'::regclass
      and c.conname = 'recurring_rules_frequency_check'
  ) then
    alter table public.recurring_rules
      add constraint recurring_rules_frequency_check
      check (frequency in ('daily', 'weekly', 'monthly', 'yearly', 'custom'));
  end if;
end $$;

update public.recurring_rules
set
  name = coalesce(name, nullif(note, ''), 'Recurring rule'),
  is_deleted = deleted_at is not null
where name is null or is_deleted = false;

create index if not exists idx_recurring_rules_next_due_active
  on public.recurring_rules (user_id, next_due_date)
  where is_active = true and is_deleted = false and deleted_at is null;

create index if not exists idx_recurring_rules_linked_entity
  on public.recurring_rules (linked_entity_type, linked_entity_id)
  where linked_entity_type is not null and linked_entity_id is not null;

-- ---------------------------------------------------------------------------
-- One occurrence per due date. The deterministic key prevents duplicate
-- transactions/notifications when users act from multiple devices.
-- ---------------------------------------------------------------------------
create table if not exists public.scheduled_events (
  id uuid primary key default extensions.uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  recurring_rule_id uuid not null references public.recurring_rules(id) on delete cascade,
  due_date date not null,
  idempotency_key text not null,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'skipped', 'overdue', 'auto_posted', 'rescheduled')),
  actual_amount numeric(14, 2),
  posted_date date,
  transaction_id uuid references public.transactions(id) on delete set null,
  rescheduled_from date,
  action_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (idempotency_key),
  unique (recurring_rule_id, due_date)
);

alter table public.scheduled_events enable row level security;

drop policy if exists "scheduled_events: own rows" on public.scheduled_events;
create policy "scheduled_events: own rows"
on public.scheduled_events
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create index if not exists idx_scheduled_events_user_status_due
  on public.scheduled_events (user_id, status, due_date);

create index if not exists idx_scheduled_events_rule_due
  on public.scheduled_events (recurring_rule_id, due_date);

-- ---------------------------------------------------------------------------
-- Ledger metadata. Keep existing transaction columns (`date`, `note`,
-- `recurring_id`) and add Phase 10 source links.
-- ---------------------------------------------------------------------------
alter table public.transactions
  add column if not exists direction text
    check (direction is null or direction in ('credit', 'debit')),
  add column if not exists foreign_amount numeric(14, 2),
  add column if not exists foreign_currency text
    check (foreign_currency is null or foreign_currency in ('USD', 'CAD', 'EUR')),
  add column if not exists exchange_rate numeric(10, 4),
  add column if not exists rate_source text
    check (rate_source is null or rate_source in ('api', 'manual')),
  add column if not exists scheduled_event_id uuid references public.scheduled_events(id) on delete set null,
  add column if not exists loan_id uuid,
  add column if not exists debt_id uuid,
  add column if not exists debt_event_id uuid,
  add column if not exists subscription_id uuid,
  add column if not exists is_deleted boolean not null default false;

update public.transactions
set
  direction = coalesce(direction, case when type = 'income' then 'credit' else 'debit' end),
  is_deleted = deleted_at is not null
where direction is null or is_deleted = false;

create index if not exists idx_transactions_scheduled_event
  on public.transactions (scheduled_event_id)
  where scheduled_event_id is not null;

create index if not exists idx_transactions_source_loan
  on public.transactions (loan_id)
  where loan_id is not null;

create index if not exists idx_transactions_source_debt
  on public.transactions (debt_id)
  where debt_id is not null;

create index if not exists idx_transactions_source_subscription
  on public.transactions (subscription_id)
  where subscription_id is not null;

create table if not exists public.transaction_splits (
  id uuid primary key default extensions.uuid_generate_v4(),
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  label text not null,
  amount numeric(14, 2) not null check (amount > 0),
  category_id uuid references public.categories(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.transaction_splits enable row level security;

drop policy if exists "transaction_splits: own transaction" on public.transaction_splits;
create policy "transaction_splits: own transaction"
on public.transaction_splits
for all
to authenticated
using (
  exists (
    select 1
    from public.transactions t
    where t.id = transaction_splits.transaction_id
      and t.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1
    from public.transactions t
    where t.id = transaction_splits.transaction_id
      and t.user_id = (select auth.uid())
  )
);

create index if not exists idx_transaction_splits_transaction_id
  on public.transaction_splits (transaction_id);

-- ---------------------------------------------------------------------------
-- Feature table extensions. Existing columns are preserved; Phase 10 columns
-- are added for richer flows.
-- ---------------------------------------------------------------------------
alter table public.loans
  add column if not exists recurring_rule_id uuid references public.recurring_rules(id) on delete set null,
  add column if not exists loan_kind text not null default 'bank'
    check (loan_kind in ('bank', 'informal')),
  add column if not exists informal_mode text
    check (informal_mode is null or informal_mode in ('no_interest', 'flat_interest', 'interest_only', 'reducing_balance')),
  add column if not exists penalty_type text
    check (penalty_type is null or penalty_type in ('flat_fee', 'compounding')),
  add column if not exists penalty_amount numeric(14, 2),
  add column if not exists first_emi_date date,
  add column if not exists status text not null default 'active'
    check (status in ('active', 'closed', 'foreclosed')),
  add column if not exists closed_at timestamptz,
  add column if not exists is_deleted boolean not null default false,
  add column if not exists deleted_at timestamptz;

update public.loans
set
  first_emi_date = coalesce(first_emi_date, next_emi_date),
  status = case when is_active then 'active' else 'closed' end,
  is_deleted = deleted_at is not null
where first_emi_date is null or status = 'active' or is_deleted = false;

create index if not exists idx_loans_recurring_rule_id on public.loans (recurring_rule_id);
create index if not exists idx_loans_user_status on public.loans (user_id, status);

create table if not exists public.loan_rate_history (
  id uuid primary key default extensions.uuid_generate_v4(),
  loan_id uuid not null references public.loans(id) on delete cascade,
  old_rate numeric(6, 4) not null,
  new_rate numeric(6, 4) not null,
  old_emi numeric(14, 2),
  new_emi numeric(14, 2),
  changed_at date not null,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.loan_rate_history enable row level security;

drop policy if exists "loan_rate_history: own loan" on public.loan_rate_history;
create policy "loan_rate_history: own loan"
on public.loan_rate_history
for all
to authenticated
using (
  exists (
    select 1 from public.loans l
    where l.id = loan_rate_history.loan_id
      and l.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.loans l
    where l.id = loan_rate_history.loan_id
      and l.user_id = (select auth.uid())
  )
);

create table if not exists public.loan_prepayments (
  id uuid primary key default extensions.uuid_generate_v4(),
  loan_id uuid not null references public.loans(id) on delete cascade,
  transaction_id uuid references public.transactions(id) on delete set null,
  amount numeric(14, 2) not null check (amount > 0),
  prepayment_mode text not null check (prepayment_mode in ('reduce_emi', 'reduce_tenure')),
  payment_date date not null,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.loan_prepayments enable row level security;

drop policy if exists "loan_prepayments: own loan" on public.loan_prepayments;
create policy "loan_prepayments: own loan"
on public.loan_prepayments
for all
to authenticated
using (
  exists (
    select 1 from public.loans l
    where l.id = loan_prepayments.loan_id
      and l.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.loans l
    where l.id = loan_prepayments.loan_id
      and l.user_id = (select auth.uid())
  )
);

create index if not exists idx_loan_rate_history_loan_id on public.loan_rate_history (loan_id);
create index if not exists idx_loan_prepayments_loan_id on public.loan_prepayments (loan_id);

alter table public.debts
  add column if not exists recurring_rule_id uuid references public.recurring_rules(id) on delete set null,
  add column if not exists total_given numeric(14, 2) not null default 0,
  add column if not exists total_received numeric(14, 2) not null default 0,
  add column if not exists has_interest boolean not null default false,
  add column if not exists interest_rate numeric(6, 4),
  add column if not exists interest_mode text
    check (interest_mode is null or interest_mode in ('simple', 'compounding')),
  add column if not exists status text not null default 'active'
    check (status in ('active', 'settled', 'archived')),
  add column if not exists is_deleted boolean not null default false,
  add column if not exists deleted_at timestamptz;

update public.debts
set
  total_given = case when type = 'they_owe' then amount else total_given end,
  total_received = case when type = 'i_owe' then amount else total_received end,
  status = case when is_settled then 'settled' else 'active' end,
  is_deleted = deleted_at is not null
where total_given = 0 or total_received = 0 or status = 'active' or is_deleted = false;

create table if not exists public.debt_events (
  id uuid primary key default extensions.uuid_generate_v4(),
  debt_id uuid not null references public.debts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  transaction_id uuid references public.transactions(id) on delete set null,
  event_type text not null
    check (event_type in ('i_gave', 'they_gave', 'i_repaid', 'they_repaid', 'settlement', 'interest_accrual', 'top_up', 'adjustment')),
  amount numeric(14, 2) not null check (amount >= 0),
  reduces_side text
    check (reduces_side is null or reduces_side in ('given_side', 'received_side', 'net')),
  event_date date not null,
  notes text,
  created_at timestamptz not null default now()
);

alter table public.debt_events enable row level security;

drop policy if exists "debt_events: own rows" on public.debt_events;
create policy "debt_events: own rows"
on public.debt_events
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create table if not exists public.debt_reschedule_log (
  id uuid primary key default extensions.uuid_generate_v4(),
  debt_id uuid not null references public.debts(id) on delete cascade,
  scheduled_event_id uuid references public.scheduled_events(id) on delete set null,
  original_due_date date not null,
  new_due_date date not null,
  rescheduled_at timestamptz not null default now(),
  notes text
);

alter table public.debt_reschedule_log enable row level security;

drop policy if exists "debt_reschedule_log: own debt" on public.debt_reschedule_log;
create policy "debt_reschedule_log: own debt"
on public.debt_reschedule_log
for all
to authenticated
using (
  exists (
    select 1 from public.debts d
    where d.id = debt_reschedule_log.debt_id
      and d.user_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.debts d
    where d.id = debt_reschedule_log.debt_id
      and d.user_id = (select auth.uid())
  )
);

create index if not exists idx_debts_recurring_rule_id on public.debts (recurring_rule_id);
create index if not exists idx_debts_user_status on public.debts (user_id, status);
create index if not exists idx_debt_events_debt_id on public.debt_events (debt_id);
create index if not exists idx_debt_events_user_date on public.debt_events (user_id, event_date);

alter table public.subscriptions
  add column if not exists recurring_rule_id uuid references public.recurring_rules(id) on delete set null,
  add column if not exists auto_debit boolean not null default false,
  add column if not exists foreign_currency text
    check (foreign_currency is null or foreign_currency in ('USD', 'CAD', 'EUR')),
  add column if not exists foreign_amount numeric(14, 2),
  add column if not exists trial_end_date date,
  add column if not exists status text not null default 'active'
    check (status in ('active', 'cancelled', 'paused')),
  add column if not exists cancelled_at timestamptz,
  add column if not exists is_deleted boolean not null default false,
  add column if not exists deleted_at timestamptz;

update public.subscriptions
set
  status = case when is_active then 'active' else 'paused' end,
  is_deleted = deleted_at is not null
where status = 'active' or is_deleted = false;

create index if not exists idx_subscriptions_recurring_rule_id on public.subscriptions (recurring_rule_id);
create index if not exists idx_subscriptions_user_status on public.subscriptions (user_id, status);

-- Foreign keys from transaction source metadata are added after target columns
-- exist. They are nullable and set-null to preserve ledger history.
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'transactions_loan_id_fkey'
  ) then
    alter table public.transactions
      add constraint transactions_loan_id_fkey foreign key (loan_id)
      references public.loans(id) on delete set null;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'transactions_debt_id_fkey'
  ) then
    alter table public.transactions
      add constraint transactions_debt_id_fkey foreign key (debt_id)
      references public.debts(id) on delete set null;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'transactions_debt_event_id_fkey'
  ) then
    alter table public.transactions
      add constraint transactions_debt_event_id_fkey foreign key (debt_event_id)
      references public.debt_events(id) on delete set null;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'transactions_subscription_id_fkey'
  ) then
    alter table public.transactions
      add constraint transactions_subscription_id_fkey foreign key (subscription_id)
      references public.subscriptions(id) on delete set null;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Notifications and device tokens.
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default extensions.uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  scheduled_event_id uuid references public.scheduled_events(id) on delete set null,
  type text not null
    check (type in ('loan_emi', 'debt_repayment', 'subscription_renewal', 'recurring_bill', 'interest_accrual', 'overdue', 'info')),
  title text not null,
  body text not null,
  related_entity_type text
    check (related_entity_type is null or related_entity_type in ('loan', 'debt', 'subscription', 'recurring_rule')),
  related_entity_id uuid,
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'delivered', 'failed')),
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

drop policy if exists "notifications: own rows" on public.notifications;
create policy "notifications: own rows"
on public.notifications
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create table if not exists public.device_tokens (
  id uuid primary key default extensions.uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  fcm_token text not null,
  device_type text not null check (device_type in ('android', 'ios', 'web')),
  device_name text,
  last_refreshed_at timestamptz not null default now(),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id, fcm_token)
);

alter table public.device_tokens enable row level security;

drop policy if exists "device_tokens: own rows" on public.device_tokens;
create policy "device_tokens: own rows"
on public.device_tokens
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create index if not exists idx_notifications_user_unread
  on public.notifications (user_id, is_read, created_at desc)
  where is_read = false;

create index if not exists idx_notifications_scheduled_event
  on public.notifications (scheduled_event_id)
  where scheduled_event_id is not null;

create index if not exists idx_device_tokens_user_active
  on public.device_tokens (user_id)
  where is_active = true;

-- ---------------------------------------------------------------------------
-- Shared updated_at trigger coverage.
-- ---------------------------------------------------------------------------
do $$
declare
  tbl text;
begin
  for tbl in
    select unnest(array[
      'recurring_rules',
      'scheduled_events',
      'notifications'
    ])
  loop
    execute format(
      'drop trigger if exists trg_set_updated_at on public.%I; ' ||
      'create trigger trg_set_updated_at before update on public.%I ' ||
      'for each row execute function public.set_updated_at();',
      tbl,
      tbl
    );
  end loop;
end;
$$;
