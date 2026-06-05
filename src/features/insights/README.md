# Insights Feature

Insights is a lightweight aggregate read feature for financial health, monthly
reporting, alerts, and trend summaries. It owns no schema and reads existing
Supabase tables/views.

## Data Flow

- `src/app/insights/page.tsx` authenticates and loads the overview through
  `server/queries.ts`.
- Server queries read `financial_health`, `notification_settings`,
  `emi_reminders`, and existing feature query helpers for transactions, budgets,
  and recurring rules.
- Infrastructure mappers normalize Supabase numeric strings before domain
  calculations.
- Domain helpers shape health bands, monthly totals, category shares, trends,
  and generated alerts.
- Components receive shaped view models and only the settings form imports this
  feature's server action.

## Business Rules

- Analytics use only valid non-deleted transaction data returned by query
  helpers.
- Savings rate is `0` when income is zero.
- Score bands are simple: under 40 needs attention, 40-69 fair, 70-89 good,
  and 90+ excellent.
- Alerts respect disabled notification settings and do not request browser
  notification permission.
- Notification thresholds are validated before updating Supabase.
