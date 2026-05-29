# Subscriptions Feature

Subscriptions track service renewals separately from recurring transaction
rules.

## Data Flow

- Routes load subscriptions through `server/queries.ts`.
- Components call only subscription server actions.
- Marking a subscription renewed advances `next_renewal_date` by its billing
  cycle; it does not create transactions in Phase 4.

## Business Rules

- Name is required.
- Amount must be greater than zero.
- Billing cycle must be weekly, monthly, quarterly, or yearly.
- Reminder days cannot be negative.
