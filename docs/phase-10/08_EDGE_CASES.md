# 08 — Edge Cases & System Rules

## Purpose

This document consolidates all cross-module constraints, guard rails, and unusual scenarios that the implementation must handle correctly. These are not UI flows — they are system-level rules that must be enforced at the database or application logic layer.

---

## 1. Deduplication Guard (All Modules)

**Problem**: If a user has two devices open simultaneously (phone + laptop), or if the Edge Function fires twice due to a timing issue, the same scheduled event could trigger two separate notifications and two separate confirmation actions — resulting in a duplicate ledger transaction.

**Solution**: Every scheduled occurrence of a recurring rule generates a deterministic `idempotency_key`:

```
idempotency_key = recurring_rule_id + "::" + due_date (YYYY-MM-DD)
```

This key has a UNIQUE constraint on the `scheduled_events` table. Any attempt to insert a second record for the same rule + date silently returns the existing record.

**Enforcement**: Application layer must use an upsert (`INSERT ... ON CONFLICT DO NOTHING`) when creating scheduled events, not a plain INSERT.

---

## 2. Soft Delete Everywhere

**Rule**: No record is ever hard-deleted. All tables use `is_deleted = true` + `deleted_at` timestamp.

**Reason**: A deleted loan may have historical transactions referencing it. A cancelled subscription has past payment records. A settled debt has an event log. Hard deleting orphans the dependent records and breaks history views.

**Application layer must**:

- Filter all active queries with `WHERE is_deleted = false`
- Have a separate "History" or "Archived" view that queries `WHERE is_deleted = true`
- Never expose a destructive delete action to the user — only "Archive" or "Cancel" or "Close"

---

## 3. Outstanding Balance Integrity (Loans)

**Rule**: `loans.outstanding_balance` is updated after every EMI payment, prepayment, or penalty. It is not recomputed from scratch every time — it is decremented/incremented by the event amount.

**Guard**: Before closing a loan, the system must verify:

```
outstanding_balance <= 0.01
```

(Allowing for floating point rounding of ₹0.01 or less)

If the user manually closes the loan via foreclosure, the outstanding balance is set to 0 after all line items are recorded. The system does not block closure if the user explicitly submits a foreclosure with the remaining balance.

**Rounding Rule**: If the final EMI results in an outstanding balance between ₹0.00 and ₹1.00 due to floating point rounding, the system auto-posts a ₹0.00 "closure adjustment" entry and marks the loan as closed.

---

## 4. Debt Balance Integrity

**Rule**: `debts.total_given` and `debts.total_received` are cached running totals updated after every `debt_event` insert. They must never be manually edited.

**Reason**: These cached values exist for performance (avoid summing all events on every page load). They are the source of truth for display.

**Net balance is always computed, never stored**:

```
net_balance = total_given - total_received
```

**Negative net**: If `net_balance < 0`, the debt has flipped direction (e.g., overpayment). The UI must display this clearly and not show a negative number without context.

**On debt event insert**: Always update the parent `debts` record in the same database transaction:

```sql
UPDATE debts
SET total_given    = total_given + [amount if debit event],
    total_received = total_received + [amount if credit event],
    updated_at     = now()
WHERE id = debt_id;
```

---

## 5. Scheduled Event Status Transitions

Valid status transitions for `scheduled_events`:

```
pending     → confirmed     (user confirms)
pending     → skipped       (user skips)
pending     → overdue       (due_date < today, no action taken)
pending     → auto_posted   (auto_post rule fires automatically)
overdue     → confirmed     (user confirms late)
overdue     → skipped       (user skips overdue event)
confirmed   → [terminal]    (no further transitions)
skipped     → [terminal]    (no further transitions)
auto_posted → [terminal]    (no further transitions)
```

**Invalid**: An event cannot go from `confirmed` back to `pending`. If a user disputes a confirmed transaction, they edit the transaction directly — the scheduled event record is not changed.

---

## 6. Next Due Date Advancement

**Rule**: When a scheduled event is resolved (confirmed, skipped, or auto-posted), the parent `recurring_rules.next_due_date` must advance to the next occurrence.

**Advancement logic**:

```
next_due_date = current_due_date + frequency_interval
```

NOT from today's date. Always from the scheduled due date.

**Exception**: If the user manually overrides the next due date after a skip, use the user-provided date.

**Edge case — already past next due date**: If the system advances `next_due_date` and the new date is already in the past (because the user was offline for multiple cycles), the Edge Function's next run will immediately create new scheduled events for all missed dates before reaching the future date.

---

## 7. Variable Amount Rules Cannot Auto-Post

**Rule**: A `recurring_rule` with `amount_type = 'variable'` cannot have `ledger_action = 'auto_post'`.

**Enforcement**: Database CHECK constraint:

```sql
CONSTRAINT no_variable_autopost CHECK (
  NOT (amount_type = 'variable' AND ledger_action = 'auto_post')
)
```

**Reason**: Auto-posting requires a known amount. Variable rules require user input before posting.

---

## 8. Loan Penalty — Compounding Mode

When a missed EMI penalty is set to `compounding`:

1. Penalty amount is added to `loans.outstanding_balance`
2. New EMI is recalculated using the updated outstanding balance:
   ```
   new_emi = outstanding_balance × (monthly_rate × (1 + monthly_rate)^remaining_months)
             / ((1 + monthly_rate)^remaining_months - 1)
   ```
3. The `recurring_rules.amount` field is updated to the new EMI amount
4. A `loan_rate_history` entry is created with `notes = "Penalty applied — compounding"`

This recalculation must happen atomically with the penalty confirmation.

---

## 9. Foreign Currency Rate Freshness

**Rule**: Exchange rates fetched from the currency API are considered stale after 1 hour.

**At notification time**: Rate fetched and stored in the notification record as `estimated_rate`.

**At confirmation time**: A fresh rate is fetched if the notification rate is > 1 hour old. If the API is unavailable, the notification rate is used with a "Using estimated rate" warning. If both are unavailable, the user must enter the amount manually (`rate_source = 'manual'`).

**Storage**: The rate stored on the transaction is always the rate at the time of user confirmation (or manual override) — not the notification-time rate.

---

## 10. FCM Token Staleness

**Rule**: If FCM returns a `registration-token-not-registered` or `invalid-registration-token` error, the `device_tokens` record must be immediately marked `is_active = false`.

The notification is still created in the `notifications` table with `status = 'failed'`. The in-app notification centre will show it on next app open.

**Token refresh**: On every app open, the FCM SDK is asked for the current token. If the token has changed (rotated), the new token is upserted into `device_tokens` and the old token is deactivated.

---

## 11. Missed Schedules on App Restart

**Scenario**: User does not open the app for 5 days. There are daily, weekly, and monthly rules due during that window.

**Handling**:

- Supabase Edge Function runs daily regardless of app state — it catches all missed dates within 24 hours
- On app open, the frontend fetches all `pending` and `overdue` scheduled events and displays them
- The in-app notification centre shows all unread notifications accumulated during the absence
- No events are auto-dismissed or merged — each occurrence is a separate record

---

## 12. Subscription Cancellation Refund

When a subscription is cancelled and a refund is logged:

- The refund transaction is posted to the ledger as a credit (income) to the linked account
- The transaction is linked to the subscription via `transactions.subscription_id`
- The transaction type is `income` with a category suggestion of "Subscription Refund"
- The subscription's cancellation flow does not block if the refund step is skipped

---

## 13. Debt Settlement Validation

When a settlement event is added:

- Settlement amount must be ≤ current outstanding net balance
- If settlement amount equals the full outstanding balance: debt status auto-updates to `settled`
- If partial: debt remains `active` with reduced balance
- Validation error shown if settlement amount > outstanding balance (user must confirm intentional overpayment before proceeding)

---

## 14. Recurring Rule Paused State

When a rule is paused:

- `is_active = false` on `recurring_rules`
- Edge Function skips paused rules — no new scheduled events are created
- Existing `pending` scheduled events (already created before pause) are NOT auto-cancelled
- User must manually resolve or skip existing pending events
- When rule is resumed: `is_active = true`, `next_due_date` set to next occurrence from today (not from the pause date)

---

## 15. Informal Loan — Interest-Only Mode

In `interest_only` informal loan mode:

- Monthly payments consist entirely of interest (no principal reduction)
- `loans.outstanding_balance` does not decrease during the interest-only period
- At the end of the tenure, a final payment of the full principal is due
- The system schedules the final principal payment as a separate `scheduled_event` with a different label ("Final Principal Payment")
- The final payment posts as a full principal transfer (no interest split)
