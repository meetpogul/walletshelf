# 03 — Debts Module

## Purpose

Track informal lending and borrowing between people. Each person gets a **Debt Account** — a running ledger of all monetary events between you and that person. The outstanding balance is always dynamically calculated from the event history, never stored as a single editable field.

---

## Core Concept: Debt Account Per Person

A debt is not a single record with one amount. It is a **person-linked account** with a timeline of events:

- Disbursements (you gave money / they gave money)
- Repayments (they paid you back / you paid them back)
- Top-ups (additional lending on existing debt)
- Settlements (non-cash resolution — barter, forgiveness)
- Interest accruals (optional, for informal interest-bearing loans)

**Outstanding Balance** is always computed:

```
Outstanding = Sum(all debit events) − Sum(all credit events)
```

---

## Balance Display (Transparent Model)

Each debt account shows three values:

```
You gave / lent:     ₹10,000   ← total disbursed by you
They gave / repaid:  ₹ 5,000   ← total received by you
──────────────────────────────
Net (they owe you):  ₹ 5,000
```

Or if you owe them:

```
They gave / lent:    ₹ 8,000
You repaid:          ₹ 3,000
──────────────────────────────
Net (you owe them):  ₹ 5,000
```

This mirrors how a bank statement looks — every event is visible, the net is derived. The user can always trace how the balance was reached.

---

## Debt Entry Direction

Every event on a debt account requires the user to explicitly select a direction. The app never infers direction automatically.

| Direction Label      | Meaning                                  | Ledger Impact                          |
| -------------------- | ---------------------------------------- | -------------------------------------- |
| **I gave**           | You paid cash to the person              | Debit your bank account                |
| **They gave**        | They paid you / repaid                   | Credit your bank account               |
| **I repaid**         | You paid back what you owe               | Debit your bank account                |
| **They repaid**      | They paid back what they owe             | Credit your bank account               |
| **Settlement**       | Non-cash resolution (barter/forgiveness) | No ledger impact                       |
| **Interest accrual** | Interest added to debt balance           | No ledger impact (internal adjustment) |
| **Top-up**           | Additional lending on existing debt      | Debit your bank account (if you gave)  |

When a direction is selected that involves cash:

- A transaction is posted to the linked bank account
- Debt event is linked to that transaction via `debt_event.transaction_id`

When a direction is settlement or interest accrual:

- No transaction is posted
- Debt event is logged with `transaction_id = null`

---

## Creation Flow

### Creating a New Debt Account

Simple fields:

- Person name
- Initial direction (I gave / They gave — sets opening balance)
- Amount (₹)
- Date
- Linked bank account (required if cash involved)
- Note (optional)

Advanced fields:

- Enable recurring repayment schedule (toggle)
- Interest rate on this debt (optional)
- Interest mode: Simple / Compounding

### Adding an Event to Existing Debt Account

User taps "+ Add Event" on any debt account:

- Direction selector (I gave / They gave / I repaid / They repaid / Settlement / Interest accrual)
- Amount (₹) — for settlement, this is the value settled (not necessarily cash)
- Date
- Linked bank account (hidden if Settlement or Interest accrual selected)
- Note (optional)

---

## Repayment Direction on Existing Debt

When an event is added that is a repayment, the user also selects **which side it reduces**:

Example — John owes you ₹10,000 (you gave), and separately borrowed you ₹5,000 (they gave):

```
You gave:   ₹10,000
They gave:  ₹ 5,000
Net:        ₹ 5,000 (John owes you)
```

John repays ₹3,000. User selects:

- "Reduces the amount I gave" → You gave column goes ₹10,000 → ₹7,000
- "Reduces the net" → Net goes ₹5,000 → ₹2,000 (no column change, just net adjustment)

This gives the user full control over accounting transparency.

---

## Recurring Repayment Schedule (Optional)

A debt can optionally have a recurring schedule. Example: John agrees to repay ₹10,000 every month.

### Setup (Advanced toggle on debt creation or edit)

- Frequency (weekly / monthly / custom)
- Amount (₹)
- Start date
- Ledger action: Manual Approval (default)

### Monthly Flow — They Owe You

1. Notification on due date: "John's repayment of ₹10,000 is due today"
2. User checks bank account
3. Options:
   - **Received** — enters amount (can be partial), posts credit to ledger, reduces debt balance
   - **Not Received / Reschedule** — picks new date, logs reschedule event with optional note
   - **Settled (non-cash)** — enters settled amount + note, reduces balance, no ledger entry

### Monthly Flow — You Owe Them

1. Notification: "Your repayment of ₹10,000 to [Person] is due today"
2. Options:
   - **Paid** — enters amount, posts debit to ledger, reduces your debt balance
   - **Reschedule** — picks new date, logs reschedule event with optional note
   - **Settled (non-cash)** — enters settled amount + note, no ledger entry

---

## Partial Repayment

If John repays ₹3,000 instead of the scheduled ₹10,000:

- User selects "Received" and enters ₹3,000
- ₹3,000 posted to ledger as credit
- Debt balance reduces by ₹3,000
- This occurrence is marked as **partially paid** — not fully resolved
- Next cycle still triggers on schedule (the ₹7,000 shortfall is not automatically carried forward as a separate event — it remains in the running balance)

---

## Top-Up (Increasing Existing Debt)

If John already owes ₹5,000 and asks for another ₹3,000:

Option A — Add to existing debt account:

- User taps "+ Add Event" → selects "I gave" → enters ₹3,000
- Running total updates: You gave ₹8,000 total, net outstanding ₹8,000 (if no repayments)
- No new debt record created

Option B — Create new debt record for John:

- User creates a second debt account with the same person name
- Both records appear under John's name in the debt list
- Balances are shown separately (not merged)

The choice is entirely up to the user. The app does not force merging or splitting.

---

## Settlement (Non-Cash / Barter / Forgiveness)

When a debt is resolved without a bank transaction:

1. User taps "+ Add Event" → selects "Settlement"
2. Enters settlement amount (₹) — the value of what was settled
3. Enters a note (e.g., "Repaid via phone repair", "Forgiven", "Settled via services")
4. Note is **optional** but strongly recommended (shown as helper text)
5. Debt balance reduces by settlement amount
6. No transaction posted to ledger
7. If partial settlement — remaining balance stays outstanding

Settlement events are visually distinct in the debt event timeline (different icon/label).

---

## Interest on Informal Debt (Advanced)

If the user charges or pays nominal interest on a peer-to-peer debt:

- Interest rate set on debt account (% per month or per annum)
- System calculates accrued interest periodically (monthly by default)
- On due date, a notification: "Interest of ₹X accrued on [Person]'s debt"
- User confirms — an **Interest Accrual** event is added to the debt log
- Debt balance increases by interest amount
- No bank transaction posted (interest is a debt-increasing event only)
- When interest is eventually repaid, it is recorded as a normal repayment event (cash → ledger entry)

---

## Reschedule History

Every time a repayment due date is rescheduled:

```
reschedule_log entry {
  debt_id: UUID
  original_due_date: Date
  new_due_date: Date
  rescheduled_at: Timestamp
  note: String | null
}
```

This log is visible in the debt account's event timeline with a "Rescheduled" label. If John reschedules 4 times, the full chain is visible:

```
Jan 1  → Rescheduled to Feb 1  (note: "salary delayed")
Feb 1  → Rescheduled to Mar 1  (note: "")
Mar 1  → Rescheduled to Mar 15 (note: "will pay after project")
Mar 15 → Received ₹10,000
```

---

## Edge Cases

| Scenario                                                       | Handling                                                                                                                    |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Two debt records exist for same person                         | Both shown under person's name, not merged — user chose to keep them separate                                               |
| Debt balance reaches ₹0                                        | Debt account auto-marked as `settled`, moved to archived view                                                               |
| Debt balance goes negative (overpaid)                          | Shown as "They overpaid" or "You overpaid" — user can add a new event to correct or create a new debt in opposite direction |
| Settlement amount exceeds outstanding balance                  | Validation warning shown, user must confirm intentional overpayment                                                         |
| Recurring schedule exists but debt is manually settled         | Schedule is deactivated automatically, user notified                                                                        |
| User forgets to mark a repayment — balance drifts from reality | No auto-correction — user adds manual events to reconcile                                                                   |
