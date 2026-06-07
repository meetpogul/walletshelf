# 09 — UX & Simple / Advanced Split

## Design Principle

Every creation form shows only the fields needed to get started. Complex configuration is collapsed under an **"Advanced Options"** toggle. The goal is: a first-time user can create any record in under 30 seconds without seeing anything confusing.

Advanced options are never hidden permanently — they are always accessible via a clearly labelled toggle below the main form.

---

## Loans — Simple / Advanced Split

### Simple Form (always visible)

| Field                  | Default            | Notes                                          |
| ---------------------- | ------------------ | ---------------------------------------------- |
| Loan name              | —                  | Free text                                      |
| Loan type              | Bank Loan          | Toggle: Bank Loan / Informal Loan              |
| Principal amount (₹)   | —                  |                                                |
| Interest rate (% p.a.) | —                  | Hidden if Informal + No Interest mode selected |
| EMI amount (₹)         | Auto-calculated    | Editable — changing it recalculates tenure     |
| Tenure (months)        | Auto-calculated    | Editable — changing it recalculates EMI        |
| Start date             | Today              |                                                |
| First EMI due date     | 1 month from start | Editable                                       |
| Linked account         | Last used account  | Dropdown                                       |
| Ledger action          | Manual Approval    | Toggle: Manual Approval / Auto Post            |

### Advanced Options (collapsed)

| Field              | Default          | Notes                                                                                                |
| ------------------ | ---------------- | ---------------------------------------------------------------------------------------------------- |
| Interest type      | Reducing Balance | Reducing Balance / Flat Rate                                                                         |
| Informal loan mode | —                | Shown only if Informal Loan selected: No Interest / Flat Interest / Interest Only / Reducing Balance |
| Penalty type       | Flat Fee         | Flat Fee / Compounding                                                                               |
| Penalty amount (₹) | —                | Shown only if Flat Fee selected                                                                      |
| Notes              | —                | Free text                                                                                            |

---

## Debts — Simple / Advanced Split

### Simple Form (always visible)

| Field                   | Default           | Notes              |
| ----------------------- | ----------------- | ------------------ |
| Person name             | —                 | Free text          |
| Opening event direction | I Gave            | I Gave / They Gave |
| Amount (₹)              | —                 |                    |
| Date                    | Today             |                    |
| Linked account          | Last used account |                    |
| Note                    | —                 | Optional           |

### Advanced Options (collapsed)

| Field                      | Default | Notes                            |
| -------------------------- | ------- | -------------------------------- |
| Enable recurring repayment | Off     | Toggle — opens schedule sub-form |
| Repayment frequency        | Monthly | Shown if recurring enabled       |
| Repayment amount (₹)       | —       | Shown if recurring enabled       |
| First repayment date       | —       | Shown if recurring enabled       |
| Interest on this debt      | Off     | Toggle                           |
| Interest rate (% p.a.)     | —       | Shown if interest enabled        |
| Interest mode              | Simple  | Simple / Compounding             |

---

## Subscriptions — Simple / Advanced Split

### Simple Form (always visible)

| Field             | Default           | Notes                                                          |
| ----------------- | ----------------- | -------------------------------------------------------------- |
| Subscription name | —                 | Free text                                                      |
| Amount (₹)        | —                 |                                                                |
| Billing frequency | Monthly           | Monthly / Quarterly / Yearly / Custom                          |
| Next billing date | —                 |                                                                |
| Linked account    | Last used account |                                                                |
| Auto-debit        | No                | Toggle: Yes (bank charges automatically) / No (I pay manually) |

### Advanced Options (collapsed)

| Field            | Default | Notes                                                         |
| ---------------- | ------- | ------------------------------------------------------------- |
| Foreign currency | Off     | Toggle                                                        |
| Currency         | USD     | USD / CAD / EUR — shown if foreign currency on                |
| Foreign amount   | —       | Shown if foreign currency on — INR equivalent shown alongside |
| Provider URL     | —       | Optional link                                                 |
| Trial end date   | —       | Optional                                                      |
| Notes            | —       | Optional                                                      |

---

## Recurring (Standard) — Simple / Advanced Split

### Simple Form (always visible)

| Field          | Default           | Notes                                                                     |
| -------------- | ----------------- | ------------------------------------------------------------------------- |
| Rule name      | —                 | Free text                                                                 |
| Type           | Expense           | Income / Expense                                                          |
| Amount type    | Fixed             | Fixed / Variable                                                          |
| Amount (₹)     | —                 | Hidden if Variable selected                                               |
| Frequency      | Monthly           | Daily / Weekly / Monthly / Quarterly / Yearly / Custom                    |
| First due date | —                 |                                                                           |
| Linked account | Last used account |                                                                           |
| Ledger action  | Manual Approval   | Manual Approval / Auto Post — Auto Post hidden if amount type is Variable |

### Advanced Options (collapsed)

| Field                  | Default | Notes                       |
| ---------------------- | ------- | --------------------------- |
| End date               | Never   | Optional                    |
| Custom interval (days) | —       | Shown if frequency = Custom |
| Category               | —       | Optional tag for reports    |
| Notes                  | —       | Optional                    |

---

## Recurring (Notification-Only / Other) — Simple / Advanced Split

### Simple Form (always visible)

| Field                | Default | Notes                                                  |
| -------------------- | ------- | ------------------------------------------------------ |
| Rule name            | —       | Free text                                              |
| Frequency            | Monthly | Daily / Weekly / Monthly / Quarterly / Yearly / Custom |
| First due date       | —       |                                                        |
| Notification message | —       | What the notification should say                       |

### Advanced Options (collapsed)

| Field                  | Default | Notes                       |
| ---------------------- | ------- | --------------------------- |
| End date               | Never   | Optional                    |
| Custom interval (days) | —       | Shown if frequency = Custom |

---

## Notification Actions — Simple / Advanced Split

### Simple (shown on notification tap)

Each notification type shows 2–3 primary action buttons depending on context.

**Loan EMI notification**:

- Confirm Payment
- Already Debited by Bank ← shows date picker for backdating
- Reschedule

**Loan EMI (Overdue)**:

- Mark Paid (backdated)
- Add Penalty & Pay
- Mark Settled

**Debt repayment notification (They Owe You)**:

- Received
- Not Received — Reschedule
- Settled (Non-Cash)

**Debt repayment notification (You Owe Them)**:

- Paid
- Reschedule
- Settled (Non-Cash)

**Subscription renewal**:

- Confirm ← amount shown, editable before confirming
- Skip this cycle
- Cancel Subscription

**Recurring bill (variable)**:

- Enter Amount & Confirm ← input field appears inline
- Skip this cycle
- Reschedule

**Notification-Only (Other)**:

- Done
- Reschedule

### Advanced (in-app notification centre — expandable per notification)

- Delivery status (sent / delivered / failed)
- Original scheduled date vs. actual action date
- Linked transaction (tap to view ledger entry)

---

## Device Management (Advanced — Settings Screen)

Hidden from main navigation. Accessible via Settings → Notifications → Manage Devices.

Shows:

- List of registered devices (device name, type, last active)
- Remove device option (marks token inactive)
- Re-send failed notification option (for notifications with `status = 'failed'`)

---

## General UX Rules

1. **Destructive actions always require confirmation** — closing a loan, cancelling a subscription, settling a debt. Show a confirmation modal with a summary of what will happen.

2. **Auto-calculated fields show their formula** — when EMI is auto-calculated, show a small helper: "Based on ₹X principal at Y% for Z months". Tapping it explains the formula.

3. **Overdue items are visually distinct** — red badge, "Overdue" label, shown at the top of their respective lists.

4. **History is always accessible** — every module has a toggle between "Active" and "History" views. Archived/deleted/closed records appear in History.

5. **Amount fields use Indian number formatting** — ₹1,00,000 not ₹100,000. Keyboard shows numeric pad on mobile.

6. **Advanced options state is remembered per module** — if a user opens Advanced Options for Loans once, it stays open for future loan creation in that session.

7. **Confirmation modals show full summary** — before posting any ledger transaction, show: amount, account, date, what category it will be tagged under. User taps "Confirm" to proceed.

8. **Reschedule always shows a date picker** — not a free text field. Default date is suggested (next week for debts, next cycle for bills).

9. **Settlement notes have placeholder text** — "e.g., Repaid via phone repair, Forgiven, Settled in goods" to guide the user without making the field mandatory.

10. **Foreign currency fields show live conversion** — as the user types the foreign amount, the INR equivalent updates in real time using the cached rate. A "Refresh rate" button fetches a fresh rate from the API.
