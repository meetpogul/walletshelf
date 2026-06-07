# Supabase Migration Workflow

This folder is the app-owned database contract. Keep schema changes in
`supabase/migrations` so the database can be recreated on another Supabase
project or applied to plain Postgres later.

## Current State

- `20260530000000_baseline_schema.sql` is a guarded baseline for a clean
  Supabase or PostgreSQL database.
- `20260606190000_phase_10_unified_scheduler.sql` is the additive Phase 10
  migration for scheduler events, notifications, source links, and richer
  finance tables.
- `20260606190500_phase_10_security_advisor_fixes.sql` revokes public RPC access
  to trigger helper functions flagged by Supabase advisors.
- `20260606191000_phase_10_finance_consolidation.sql` contains the Finance
  triggers and atomic ledger RPCs.
- `20260606191500_phase_10_scheduler_cron.sql` configures the daily worker when
  its Vault secrets are already present.
- `20260606200000_phase_10_backend_hardening.sql` adds locked worker claims,
  retry-safe auto-posting, and overdue trial notifications.
- `20260606210846_seed_default_categories.sql` idempotently restores the
  system categories required by a clean install.

## Baseline From Live Supabase

Install/use the Supabase CLI through pnpm and pull the current live schema:

```powershell
pnpm dlx supabase@latest login
pnpm dlx supabase@latest link --project-ref gfcjvmrwqkecfrksbhzu
pnpm dlx supabase@latest db pull phase_10_remote_baseline
```

Review the generated baseline before committing it. If the remote migration
history and local files are out of sync, use `supabase migration repair` only
after reviewing the exact version list.

## Applying To Another Target

Supabase target:

```powershell
pnpm dlx supabase@latest link --project-ref <new-project-ref>
pnpm dlx supabase@latest db push --dry-run
pnpm dlx supabase@latest db push
```

Plain Postgres target:

```powershell
$env:PGPASSWORD = "<password>"
Get-ChildItem supabase/migrations/*.sql |
  Sort-Object Name |
  ForEach-Object { psql "<postgres-connection-string>" -v ON_ERROR_STOP=1 -f $_.FullName }
```

Do not commit database passwords, service-role keys, or downloaded service
account JSON files.

## Scheduler And FCM Secrets

Deploy `process-finance-schedules`, then configure secrets in Supabase:

```powershell
pnpm dlx supabase@latest secrets set `
  CRON_SECRET="<random-secret>" `
  FIREBASE_PROJECT_ID="msp-expense-manager" `
  FIREBASE_CLIENT_EMAIL="<service-account-email>" `
  FIREBASE_PRIVATE_KEY="<private-key>"
```

Store `project_url` and the same secret as `finance_cron_secret` in Supabase
Vault, then run:

```sql
select public.configure_finance_scheduler();
```

The job runs at 02:30 UTC (08:00 IST). Firebase credentials belong in Edge
Function secrets, not in this repository or browser environment variables.
