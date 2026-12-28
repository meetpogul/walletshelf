-- Supabase no longer promises that new tables are reachable through its API: a
-- project can give anon, authenticated and service_role no rights at all unless
-- a migration grants them. So every right the app relies on is stated here.
-- Row level security still decides which rows each person sees.

grant usage on schema public to anon, authenticated, service_role;

-- Older projects granted the anonymous visitor everything. It needs none of it,
-- apart from the daily keep-alive read, which row level security leaves empty.
revoke all on all tables in schema public from anon;
grant select on public.categories to anon;

grant select, insert, update, delete on table
  public.accounts,
  public.budgets,
  public.categories,
  public.debt_events,
  public.debt_reschedule_log,
  public.debts,
  public.device_tokens,
  public.loan_payments,
  public.loan_prepayments,
  public.loan_rate_history,
  public.loans,
  public.notification_settings,
  public.notifications,
  public.profiles,
  public.projects,
  public.recurring_rules,
  public.savings_goals,
  public.scheduled_events,
  public.subscriptions,
  public.transaction_splits,
  public.transactions,
  public.wishlist
to authenticated;

grant select on table
  public.debt_account_balances,
  public.emi_reminders,
  public.financial_health,
  public.loan_analytics
to authenticated;

-- Narrower on purpose: each of these is only written one way.
grant select, insert on table public.applied_requests to authenticated;
grant select on table public.category_copies to authenticated;
grant insert on table public.feedback to authenticated;

-- The scheduled job signs in with the service role.
grant select, insert, update, delete on all tables in schema public to service_role;
revoke all on public.category_moves from service_role;
