-- Portable baseline for the schema that existed before the local-first and
-- unified Finance migrations. Every object is guarded so this can also be
-- adopted by the original Supabase project without replacing live tables.

create schema if not exists extensions;
create schema if not exists auth;
create extension if not exists "uuid-ossp" with schema extensions;
create extension if not exists pgcrypto with schema extensions;

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin bypassrls;
  end if;
end $$;

do $$
begin
  if to_regclass('auth.users') is null then
    create table auth.users (
      id uuid primary key default extensions.uuid_generate_v4(),
      email text,
      raw_user_meta_data jsonb not null default '{}'::jsonb,
      created_at timestamptz not null default now()
    );
  end if;
end $$;

do $$
begin
  if to_regprocedure('auth.uid()') is null then
    execute $function$
      create function auth.uid()
      returns uuid
      language sql
      stable
      as $body$
        select nullif(current_setting('app.current_user_id', true), '')::uuid
      $body$
    $function$;
  end if;
end $$;

do $$
begin
  if to_regprocedure('auth.role()') is null then
    execute $function$
      create function auth.role()
      returns text
      language sql
      stable
      as $body$
        select coalesce(
          nullif(current_setting('app.current_role', true), ''),
          current_user
        )
      $body$
    $function$;
  end if;
end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  daily_limit numeric(14, 2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.accounts (
  id uuid primary key default extensions.uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  type text not null
    check (type in ('cash', 'bank', 'credit_card', 'upi', 'wallet', 'other')),
  balance numeric(14, 2) not null default 0,
  color text,
  icon text,
  is_default boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.categories (
  id uuid primary key default extensions.uuid_generate_v4(),
  user_id uuid references public.profiles(id) on delete cascade,
  name text not null,
  icon text,
  color text,
  type text not null check (type in ('income', 'expense', 'both')),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.savings_goals (
  id uuid primary key default extensions.uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  target_amount numeric(14, 2) not null check (target_amount > 0),
  current_amount numeric(14, 2) not null default 0,
  deadline date,
  icon text,
  color text,
  is_achieved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default extensions.uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  icon text,
  color text,
  budget numeric(14, 2),
  start_date date,
  end_date date,
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default extensions.uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete restrict,
  category_id uuid references public.categories(id) on delete set null,
  type text not null check (type in ('income', 'expense')),
  amount numeric(14, 2) not null check (amount > 0),
  note text,
  merchant_name text,
  date date not null,
  time time,
  payment_method text,
  is_recurring boolean not null default false,
  recurring_id uuid,
  savings_goal_id uuid references public.savings_goals(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.budgets (
  id uuid primary key default extensions.uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  amount numeric(14, 2) not null check (amount > 0),
  period text not null check (period in ('weekly', 'monthly', 'yearly')),
  start_date date not null,
  end_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.wishlist (
  id uuid primary key default extensions.uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  savings_goal_id uuid references public.savings_goals(id) on delete set null,
  name text not null,
  amount numeric(14, 2) not null check (amount > 0),
  priority text not null default 'medium'
    check (priority in ('low', 'medium', 'high')),
  target_date date,
  url text,
  notes text,
  is_purchased boolean not null default false,
  purchased_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.loans (
  id uuid primary key default extensions.uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  account_id uuid references public.accounts(id) on delete set null,
  name text not null,
  lender_name text,
  loan_type text not null default 'other'
    check (loan_type in (
      'home', 'car', 'personal', 'education', 'business', 'gold', 'other'
    )),
  principal_amount numeric(14, 2) not null check (principal_amount > 0),
  outstanding_amount numeric(14, 2) not null check (outstanding_amount >= 0),
  interest_rate numeric(8, 4) not null default 0,
  interest_type text not null default 'reducing'
    check (interest_type in ('reducing', 'flat')),
  emi_amount numeric(14, 2) not null check (emi_amount > 0),
  emi_day integer not null default 1 check (emi_day between 1 and 31),
  emi_reminder_days integer not null default 2 check (emi_reminder_days >= 0),
  low_balance_threshold numeric(14, 2),
  tenure_months integer not null check (tenure_months > 0),
  months_paid integer not null default 0 check (months_paid >= 0),
  start_date date not null,
  end_date date not null,
  next_emi_date date not null,
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.loan_payments (
  id uuid primary key default extensions.uuid_generate_v4(),
  loan_id uuid not null references public.loans(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  transaction_id uuid references public.transactions(id) on delete set null,
  payment_type text not null default 'emi'
    check (payment_type in (
      'emi', 'interest_only', 'extra', 'partial', 'foreclosure'
    )),
  payment_date date not null,
  total_amount numeric(14, 2) not null check (total_amount > 0),
  principal_amount numeric(14, 2) not null default 0,
  interest_amount numeric(14, 2) not null default 0,
  extra_amount numeric(14, 2) not null default 0,
  outstanding_after numeric(14, 2) not null default 0,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.debts (
  id uuid primary key default extensions.uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  person_name text not null,
  amount numeric(14, 2) not null check (amount > 0),
  type text not null check (type in ('i_owe', 'they_owe')),
  note text,
  due_date date,
  is_settled boolean not null default false,
  settled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default extensions.uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  account_id uuid references public.accounts(id) on delete set null,
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  amount numeric(14, 2) not null check (amount > 0),
  billing_cycle text not null
    check (billing_cycle in ('weekly', 'monthly', 'quarterly', 'yearly')),
  next_renewal_date date not null,
  last_used_date date,
  reminder_days integer not null default 3 check (reminder_days >= 0),
  url text,
  notes text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.recurring_rules (
  id uuid primary key default extensions.uuid_generate_v4(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete restrict,
  category_id uuid references public.categories(id) on delete set null,
  type text not null check (type in ('income', 'expense')),
  amount numeric(14, 2) not null check (amount > 0),
  note text,
  frequency text not null
    check (frequency in ('daily', 'weekly', 'biweekly', 'monthly', 'yearly')),
  start_date date not null,
  end_date date,
  next_due_date date not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.transactions'::regclass
      and conname = 'transactions_recurring_id_fkey'
  ) then
    alter table public.transactions
      add constraint transactions_recurring_id_fkey
      foreign key (recurring_id)
      references public.recurring_rules(id)
      on delete set null;
  end if;
end $$;

create table if not exists public.notification_settings (
  id uuid primary key default extensions.uuid_generate_v4(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  emi_reminder boolean not null default true,
  emi_reminder_days integer not null default 2,
  low_balance_alert boolean not null default true,
  budget_alert boolean not null default true,
  budget_alert_threshold integer not null default 80,
  large_transaction_alert boolean not null default true,
  large_transaction_amount numeric(14, 2),
  recurring_reminder boolean not null default true,
  recurring_reminder_days integer not null default 1,
  debt_reminder boolean not null default true,
  debt_reminder_days integer not null default 2,
  savings_milestone_alert boolean not null default true,
  loan_milestone_alert boolean not null default true,
  weekly_digest boolean not null default true,
  monthly_report boolean not null default true,
  daily_limit_alert boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;

  insert into public.notification_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles',
    'accounts',
    'categories',
    'transactions',
    'budgets',
    'savings_goals',
    'projects',
    'wishlist',
    'loans',
    'loan_payments',
    'debts',
    'subscriptions',
    'recurring_rules',
    'notification_settings'
  ]
  loop
    execute format('alter table public.%I enable row level security', table_name);
  end loop;
end $$;

drop policy if exists "profiles: own row" on public.profiles;
create policy "profiles: own row"
on public.profiles for all to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

drop policy if exists "categories: readable rows" on public.categories;
create policy "categories: readable rows"
on public.categories for select to authenticated
using (user_id is null or (select auth.uid()) = user_id);

drop policy if exists "categories: own mutations" on public.categories;
create policy "categories: own mutations"
on public.categories for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

do $$
declare
  table_name text;
  policy_name text;
begin
  foreach table_name in array array[
    'accounts',
    'transactions',
    'budgets',
    'savings_goals',
    'projects',
    'wishlist',
    'loans',
    'loan_payments',
    'debts',
    'subscriptions',
    'recurring_rules',
    'notification_settings'
  ]
  loop
    policy_name := table_name || ': own rows';
    execute format('drop policy if exists %I on public.%I', policy_name, table_name);
    execute format(
      'create policy %I on public.%I for all to authenticated ' ||
      'using ((select auth.uid()) = user_id) ' ||
      'with check ((select auth.uid()) = user_id)',
      policy_name,
      table_name
    );
  end loop;
end $$;

drop policy if exists "categories: shared defaults" on public.categories;
create policy "categories: shared defaults"
on public.categories
for select
to authenticated
using (user_id is null);

create index if not exists idx_accounts_user_id on public.accounts (user_id);
create index if not exists idx_categories_user_id on public.categories (user_id);
create index if not exists idx_transactions_user_date
  on public.transactions (user_id, date desc);
create index if not exists idx_budgets_user_id on public.budgets (user_id);
create index if not exists idx_goals_user_id on public.savings_goals (user_id);
create index if not exists idx_projects_user_id on public.projects (user_id);
create index if not exists idx_wishlist_user_id on public.wishlist (user_id);
create index if not exists idx_loans_user_id on public.loans (user_id);
create index if not exists idx_loan_payments_loan_id
  on public.loan_payments (loan_id, payment_date desc);
create index if not exists idx_debts_user_id on public.debts (user_id);
create index if not exists idx_subscriptions_user_id
  on public.subscriptions (user_id, next_renewal_date);
create index if not exists idx_recurring_rules_user_due
  on public.recurring_rules (user_id, next_due_date);

-- The views below filter on deleted_at, which later migrations also add.
-- Without these two columns an empty database cannot be built.
alter table public.loans add column if not exists deleted_at timestamptz;
alter table public.loan_payments add column if not exists deleted_at timestamptz;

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
  null::date as projected_finish_date,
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

drop view if exists public.emi_reminders;
create view public.emi_reminders
with (security_invoker = true)
as
select
  l.user_id,
  l.id as loan_id,
  l.name as loan_name,
  l.lender_name,
  l.emi_amount,
  l.next_emi_date,
  (l.next_emi_date - current_date) as days_until_emi,
  coalesce(a.balance < l.emi_amount, false) as insufficient_balance,
  coalesce(
    l.low_balance_threshold is not null
      and a.balance < l.low_balance_threshold,
    false
  ) as low_balance_warning
from public.loans l
left join public.accounts a on a.id = l.account_id
where l.is_active = true
  and l.deleted_at is null;

drop view if exists public.financial_health;
create view public.financial_health
with (security_invoker = true)
as
with monthly as (
  select
    p.id as user_id,
    coalesce(sum(t.amount) filter (
      where t.type = 'income'
        and t.date >= date_trunc('month', current_date)::date
        and t.deleted_at is null
    ), 0) as monthly_income,
    coalesce(sum(t.amount) filter (
      where t.type = 'expense'
        and t.date >= date_trunc('month', current_date)::date
        and t.deleted_at is null
    ), 0) as monthly_expense
  from public.profiles p
  left join public.transactions t on t.user_id = p.id
  group by p.id
),
loan_totals as (
  select
    user_id,
    coalesce(sum(emi_amount) filter (where is_active), 0) as total_monthly_emi
  from public.loans
  group by user_id
),
goal_totals as (
  select
    user_id,
    coalesce(sum(current_amount), 0) as total_saved
  from public.savings_goals
  group by user_id
)
select
  m.user_id,
  case when m.monthly_income > 0
    then least(
      greatest(
        ((m.monthly_income - m.monthly_expense) / m.monthly_income) * 30,
        0
      ),
      30
    )
    else 0
  end::numeric(8, 2) as savings_rate_score,
  20::numeric(8, 2) as budget_score,
  20::numeric(8, 2) as debt_score,
  10::numeric(8, 2) as emergency_fund_score,
  50::numeric(8, 2) as total_score,
  m.monthly_income::numeric(14, 2),
  m.monthly_expense::numeric(14, 2),
  coalesce(l.total_monthly_emi, 0)::numeric(14, 2) as total_monthly_emi,
  coalesce(g.total_saved, 0)::numeric(14, 2) as total_saved
from monthly m
left join loan_totals l on l.user_id = m.user_id
left join goal_totals g on g.user_id = m.user_id;
