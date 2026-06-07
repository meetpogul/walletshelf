# Scheduler

The scheduler is the Phase 10 orchestration layer for recurring bills, loan EMIs,
debt repayments, subscription renewals, and notification-only reminders.

- `recurring_rules` stores the rule and its Phase 10 metadata.
- `scheduled_events` stores one due occurrence per rule/date using an
  idempotency key so duplicate clicks or device syncs do not double-post.
- Server actions confirm, skip, reschedule, generate due events, auto-post due
  events, and register FCM device tokens.
- Application use cases use repositories only; tests use in-memory repositories
  and never call Supabase.

Server modules are intentionally not exported from the feature barrel. Import
`server/actions`, `server/queries`, or `server/processor` directly.
