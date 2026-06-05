-- Phase 8 local-first sync prerequisites.
-- Adds missing timestamps, soft-delete markers, update triggers, and sync indexes.

alter table categories
  add column if not exists updated_at timestamptz default now();

alter table loan_payments
  add column if not exists updated_at timestamptz default now();

alter table savings_goals
  add column if not exists deleted_at timestamptz default null;

alter table projects
  add column if not exists deleted_at timestamptz default null;

alter table wishlist
  add column if not exists deleted_at timestamptz default null;

alter table loans
  add column if not exists deleted_at timestamptz default null;

alter table loan_payments
  add column if not exists deleted_at timestamptz default null;

alter table debts
  add column if not exists deleted_at timestamptz default null;

alter table subscriptions
  add column if not exists deleted_at timestamptz default null;

alter table recurring_rules
  add column if not exists deleted_at timestamptz default null;

create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

do $$
declare
  tbl text;
begin
  for tbl in
    select unnest(array[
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
    ])
  loop
    execute format(
      'drop trigger if exists trg_set_updated_at on %I; ' ||
      'create trigger trg_set_updated_at before update on %I ' ||
      'for each row execute function set_updated_at();',
      tbl,
      tbl
    );
  end loop;
end;
$$;

create index if not exists idx_accounts_updated_at on accounts (updated_at);
create index if not exists idx_categories_updated_at on categories (updated_at);
create index if not exists idx_transactions_updated_at on transactions (updated_at);
create index if not exists idx_budgets_updated_at on budgets (updated_at);
create index if not exists idx_savings_goals_updated_at on savings_goals (updated_at);
create index if not exists idx_projects_updated_at on projects (updated_at);
create index if not exists idx_wishlist_updated_at on wishlist (updated_at);
create index if not exists idx_loans_updated_at on loans (updated_at);
create index if not exists idx_loan_payments_updated_at on loan_payments (updated_at);
create index if not exists idx_debts_updated_at on debts (updated_at);
create index if not exists idx_subscriptions_updated_at on subscriptions (updated_at);
create index if not exists idx_recurring_rules_updated_at on recurring_rules (updated_at);
create index if not exists idx_notification_settings_updated_at on notification_settings (updated_at);
