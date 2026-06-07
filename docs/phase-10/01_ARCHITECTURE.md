# 01 — Unified Architecture

## Core Concept

All four financial modules (Loans, Debts, Subscriptions, Recurring/Other) share two central primitives:

- **`recurring_rules`** — the scheduling engine. Defines when something happens, how often, and what ledger action to take.
- **`transactions`** — the ledger. Every real monetary event that touches a bank account is recorded here.

Feature-specific data (loan principal, debt person name, subscription URL) lives in separate tables that link to `recurring_rules` via a foreign key.

---

## Module Map

```
recurring_rules (scheduler)
├── loans           → links to recurring_rules for EMI scheduling
├── subscriptions   → links to recurring_rules for renewal scheduling
├── debts           → optionally links to recurring_rules for repayment reminders
└── (standard)      → recurring_rules used directly for bills, salary, notifications
```

Debts are the only module where the `recurring_rules` link is optional. A debt can exist with no schedule (one-time lending) or with a schedule (monthly repayment reminder).

---

## Ledger Integration By Module

| Module                        | Posts to Ledger?      | Trigger                                              |
| ----------------------------- | --------------------- | ---------------------------------------------------- |
| Loans                         | Yes — always          | EMI payment, prepayment, foreclosure                 |
| Debts                         | Yes — when cash moves | Disbursement, repayment (not for barter/forgiveness) |
| Subscriptions                 | Yes — on confirmation | User confirms renewal amount                         |
| Recurring (standard)          | Yes — on confirmation | User enters amount and confirms                      |
| Recurring (other/notify-only) | No                    | Notification only, no ledger action                  |

---

## Conceptual Class Diagram

```
RecurringRule
├── id: UUID
├── user_id: UUID
├── type: "standard" | "loan" | "subscription" | "debt" | "notification_only"
├── amount_type: "fixed" | "variable"
├── ledger_action: "auto_post" | "manual_approval" | "none"
├── frequency: "daily" | "weekly" | "monthly" | "quarterly" | "yearly" | "custom"
├── next_due_date: Date
├── is_active: Boolean
└── is_deleted: Boolean (soft delete)

Transaction
├── id: UUID
├── user_id: UUID
├── account_id: UUID
├── amount: Decimal (INR)
├── foreign_amount: Decimal | null
├── foreign_currency: "USD" | "CAD" | "EUR" | null
├── exchange_rate: Decimal | null
├── rate_source: "api" | "manual" | null
├── type: "income" | "expense" | "transfer"
├── recurring_rule_id: UUID | null
├── loan_id: UUID | null
├── debt_id: UUID | null
├── subscription_id: UUID | null
└── is_deleted: Boolean (soft delete)

Loan
├── id: UUID
├── recurring_rule_id: UUID
└── [see 02_LOANS.md]

Debt
├── id: UUID
├── recurring_rule_id: UUID | null
└── [see 03_DEBTS.md]

Subscription
├── id: UUID
├── recurring_rule_id: UUID
└── [see 04_SUBSCRIPTIONS.md]
```

---

## Scheduled Event Lifecycle

Every time a `recurring_rule` fires (due date reached), the system:

1. Creates a `scheduled_event` record with status `pending`
2. Sends a push notification via FCM (if `ledger_action` is not `none`)
3. Creates an in-app notification record (always)
4. Waits for user action (confirm / reschedule / skip / already-debited)
5. On confirmation — posts transaction to ledger, advances `next_due_date`
6. On skip — advances `next_due_date` without posting
7. On reschedule — updates due date for this occurrence only, logs reschedule history

For `auto_post` rules: step 4 is skipped — transaction posts automatically, notification is informational.

---

## Deduplication Guard

To prevent duplicate transactions when the same event is confirmed twice (e.g. user taps confirm on two devices), every scheduled event generates a deterministic ID:

```
scheduled_event.idempotency_key = rule_id + "::" + due_date (YYYY-MM-DD)
```

The database enforces a unique constraint on this key. A second confirmation attempt returns the existing record silently.

---

## Soft Delete Policy

All records across all tables use soft delete (`is_deleted = true`, `deleted_at = timestamp`). Nothing is hard deleted. This preserves:

- Loan history after closure
- Subscription history after cancellation
- Debt records after settlement
- Recurring rule history after deactivation

Archived records are hidden from active views but visible in history/report views.
