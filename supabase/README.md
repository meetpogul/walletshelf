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
pnpm dlx supabase@latest link --project-ref your-project-ref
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

## Scheduled payments

The app runs these itself: Vercel calls `/api/cron/finance-schedules` once a day
(see [SETUP.md](../SETUP.md), Deploy). Nothing has to be set up in Supabase.

## Phone alerts (optional)

The Vercel job does not send phone push alerts. The
`process-finance-schedules` function does, so set it up only if you want them.
It does the same daily work first, and running both is safe: nothing is created
or posted twice. It runs with the service role key, so it refuses any call
without the `x-cron-secret` header.

```powershell
pnpm dlx supabase@latest functions deploy process-finance-schedules
```

```powershell
pnpm dlx supabase@latest secrets set CRON_SECRET="<long-random-value>" FIREBASE_PROJECT_ID="<firebase-project-id>" FIREBASE_CLIENT_EMAIL="<service-account-email>" FIREBASE_PRIVATE_KEY="<private-key>"
```

Then, in the SQL editor, store the same value and the project address in Vault
and schedule the job (02:30 UTC, 08:00 IST):

```sql
select vault.create_secret('https://<project-ref>.supabase.co', 'project_url');
select vault.create_secret('<the same long random value>', 'finance_cron_secret');
select public.configure_finance_scheduler();
```
