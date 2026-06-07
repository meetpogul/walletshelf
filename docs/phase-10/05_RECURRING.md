# 05 — Recurring & Other Module

## Purpose

Two sub-types live here:

- **Standard Recurring** — regular income or expense transactions with known or variable amounts (salary, rent, electricity bill, EMI from a non-loan source)
- **Notification-Only (Other)** — reminder-only rules with no ledger connection (medicine reminders, task reminders, variable bills where the user just wants a nudge)

Both are implemented as `recurring_rules` records. The difference is the `ledger_action` field.

---

## Sub-Types

| Sub-Type                      | `ledger_action`                  | `amount_type` | Posts to Ledger?               |
| ----------------------------- | -------------------------------- | ------------- | ------------------------------ |
| Standard Recurring (fixed)    | `auto_post` or `manual_approval` | `fixed`       | Yes                            |
| Standard Recurring (variable) | `manual_approval`                | `variable`    | Yes — after user enters amount |
| Notification-Only             | `none`                           | `variable`    | Never                          |

---

## Standard Recurring

### Use Cases

- Monthly salary credit
- Rent payment
- Electricity / gas / water bill (variable amount)
- Insurance premium
- Fixed monthly transfer to savings

### Creation Form

#### Simple Fields (always visible)

- Rule name (e.g., "Electricity Bill", "Salary", "Rent")
- Type: **Income** / **Expense**
- Amount type: **Fixed** / **Variable**
- Amount (₹) — hidden if Variable selected
- Frequency: Daily / Weekly / Monthly / Quarterly / Yearly / Custom
- Start date / First due date
- Linked account
- Ledger action: **Manual Approval** (default) / **Auto Post**

#### Advanced Fields (collapsed by default)

- End date (optional — for rules with a known end)
- Custom frequency interval (e.g., every 45 days)
- Category tag (for reports)
- Notes / description

---

## Variable Amount Flow (Manual Approval)

For rules where the amount changes each cycle (e.g., electricity bill):

1. Notification on due date: "Electricity Bill is due — enter amount to post"
2. User opens notification
3. Options:
   - **Enter Amount & Confirm** — user types actual bill amount, selects account, posts to ledger
   - **Skip this cycle** — no ledger entry, schedule advances to next period
   - **Reschedule** — changes due date for this occurrence

---

## Fixed Amount Flow

### Manual Approval

1. Notification: "Rent of ₹15,000 due today"
2. User confirms → transaction posted to ledger
3. Options also include: Skip / Reschedule

### Auto Post

1. Transaction posts automatically on due date
2. Notification sent: "Rent of ₹15,000 posted automatically"
3. Transaction is editable within 24 hours if needed

---

## Notification-Only (Other)

### Use Cases

- Variable bills where user only wants a reminder, not ledger posting
- Medicine or health reminders
- Task reminders tied to a schedule
- Any recurring reminder without financial value

### Behaviour

- No transaction is ever posted to ledger
- `ledger_action = "none"` permanently
- Notification is sent on due date
- User can mark as **Done** (advances schedule) or **Snooze / Reschedule**
- "Done" does not post anything — it only advances the next due date

### Creation Form

#### Simple Fields

- Rule name
- Frequency
- Start date / First due date
- Notification message (what the notification should say)

#### Advanced Fields

- Custom skip behaviour (see below)
- End date

---

## Skip Cycle Behaviour

When a user skips a cycle (for any recurring type):

- Default: `next_due_date` advances by one full frequency period from the **originally scheduled date**
- Example: Monthly rule due June 1st, user skips on June 10th → next due **July 1st** (not July 10th)
- After skipping, a date override option appears: "Next due: July 1 — [Change]"
- User can tap Change to set a custom next due date if the default is wrong

This preserves schedule integrity by default while giving flexibility when needed.

---

## Missed / Overdue Recurring Rules

If a recurring rule's due date passes without user action:

- Notification remains in the in-app notification list as **Overdue**
- Next cycle triggers as a **new separate Pending notification**
- Both are independent events — user resolves them separately
- Overdue events do not auto-dismiss or expire
- User must explicitly: Confirm / Skip / Reschedule each overdue event

---

## Recurring Rule Lifecycle States

```
active      → rule is running, events trigger on schedule
paused      → rule is temporarily stopped, no events trigger
ended       → rule reached its end_date naturally
deleted     → rule soft-deleted by user (archived, visible in history)
```

User can pause and resume a rule at any time. Pausing does not delete pending notifications already in the queue.

---

## Edge Cases

| Scenario                                                | Handling                                                                                                                               |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Variable amount rule on auto_post                       | Not allowed — variable rules always require manual_approval (validation at creation)                                                   |
| User ignores notification-only rule for months          | Events stack as Overdue in notification list — user bulk-dismisses or resolves individually                                            |
| Frequency set to "custom" — what intervals are allowed? | Any number of days (minimum 1) — e.g., every 45 days                                                                                   |
| Rule end date is in the past at creation                | Validation error — end date must be after first due date                                                                               |
| Salary credited 2 days early — rule due date wrong      | User confirms early and the system posts with actual date — next due date advances from the scheduled date, not the early posting date |
| Two rules have the same name                            | Allowed — no uniqueness constraint on rule names                                                                                       |
