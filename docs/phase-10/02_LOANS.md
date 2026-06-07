# 02 — Loans Module

## Purpose

Track formal bank loans and informal personal loans. Each loan is tied to a `recurring_rules` record for EMI scheduling. Every payment posts a ledger transaction to the linked bank account.

---

## Loan Types

### Bank Loan (default)

- Reducing-balance EMI (standard amortization)
- Interest rate applied on outstanding principal each period
- Fixed EMI amount computed from principal, rate, and tenure

### Informal Loan

- User-configured repayment mode (selected at creation)
- Supports lending money to someone or borrowing from someone
- Four sub-modes available:

| Mode               | Description                                                          |
| ------------------ | -------------------------------------------------------------------- |
| `no_interest`      | Simple principal repayment only                                      |
| `flat_interest`    | Total interest added upfront to principal, split equally across EMIs |
| `interest_only`    | Monthly interest payments, full principal returned at end            |
| `reducing_balance` | Same as bank loan — EMI calculated on reducing outstanding principal |

---

## Creation Form

### Simple Fields (always visible)

- Loan name / label
- Loan type toggle: **Bank Loan** (default) / **Informal Loan**
- Total principal amount (₹)
- EMI amount (₹) — auto-calculated or manual entry
- Interest rate (% per annum)
- Loan start date
- First EMI due date
- Tenure (months) — auto-calculated if EMI amount is entered, or vice versa
- Linked bank account (account from which EMI debits)
- Ledger action: **Manual Approval** (default) / **Auto Post**

### Advanced Fields (collapsed by default)

- Interest type: **Reducing Balance** (default for Bank) / **Flat Rate**
- Informal loan mode selector (only shown if Informal Loan selected)
- Penalty type: **Flat Fee** (default) / **Compounding** — user sets per loan
- Penalty amount (₹) — used when flat fee penalty applies

---

## EMI Payment Flow

### Manual Approval (default)

1. Notification sent on EMI due date: "EMI of ₹X due for [Loan Name]"
2. User opens notification
3. Options presented:
   - **Confirm Payment** — posts ledger transaction, advances schedule
   - **Already Debited by Bank** — posts ledger transaction backdated to debit date (user enters actual date)
   - **Add Penalty** — adds penalty amount before confirming
   - **Reschedule** — changes due date for this occurrence only
4. On confirm — transfer transaction posted from linked account to loan account, split into principal + interest portions

### Auto Post

1. Transaction posts automatically on due date
2. Informational notification sent: "EMI of ₹X posted for [Loan Name]"
3. User can still edit the posted transaction within 24 hours if amount differs

---

## Interest Calculation

### Reducing Balance

```
Monthly Rate = Annual Rate / 12 / 100
Interest Portion = Outstanding Principal × Monthly Rate
Principal Portion = EMI Amount − Interest Portion
New Outstanding = Outstanding Principal − Principal Portion
```

### Flat Rate

```
Total Interest = Principal × Annual Rate / 100 × Tenure in Years
Total Payable = Principal + Total Interest
EMI = Total Payable / Tenure in Months
Interest Portion per EMI = Total Interest / Tenure in Months
Principal Portion per EMI = Principal / Tenure in Months
```

Each EMI transaction is stored as a **split transaction**:

- Line 1: Transfer (principal portion) — reduces loan account balance
- Line 2: Expense (interest portion) — logged as interest expense category

---

## Prepayment (Big / Extra Payment)

When user makes a payment larger than the standard EMI:

1. User taps "Make Extra Payment" on the loan
2. Enters amount (must be ≤ outstanding principal + any accrued interest)
3. **Prepayment mode selector appears:**
   - **Reduce EMI** — tenure stays the same, EMI recalculated lower
   - **Reduce Tenure** — EMI stays the same, loan closes earlier
4. System recalculates amortization schedule forward from this point
5. Transaction posted to ledger (principal reduction + any interest component)
6. Historical transactions and interest splits are not altered

---

## Missed EMI Handling

When an EMI due date passes without confirmation:

- Original EMI notification remains in notification list as **Overdue**
- Next cycle's EMI triggers as a **new separate Pending notification**
- Both are independent — user resolves them separately
- Overdue EMI resolution options:
  - **Mark Paid** — posts backdated transaction to ledger
  - **Add Penalty then Pay** — adds penalty amount (flat or compounding per loan setting), then posts
  - **Mark Settled** — closes the overdue EMI with a note, no ledger entry

### Compounding Penalty

- Penalty amount is added to outstanding principal
- Future EMIs are recalculated on the new (higher) principal
- Recalculation is logged with a timestamp and reason

### Flat Fee Penalty

- Penalty is posted as a separate expense transaction
- Outstanding principal and EMI schedule are unchanged

---

## Foreclosure (Early Loan Closure)

User taps "Close Loan" on an active loan:

1. System shows current outstanding balance
2. User adds one or more line items:
   - **Loan Amount** (required) — must be ≤ outstanding balance
   - **Foreclosure Charge** (optional, repeatable) — label + amount
   - **Other Charges** (optional, repeatable) — label + amount
3. Each line item posts as a separate ledger transaction
4. Loan marked as `closed`, `recurring_rule` deactivated (soft deleted)
5. Loan remains visible in history

---

## Floating Interest Rate Updates

If the bank changes the interest rate mid-loan:

1. User navigates to loan settings and updates the interest rate
2. System recalculates EMI and amortization schedule forward from the current outstanding balance
3. Historical interest splits (past transactions) are not changed
4. A log entry is created: "Interest rate updated from X% to Y% on [date], EMI changed from ₹A to ₹B"

---

## Ledger Transaction Structure (per EMI)

```
transaction {
  type: "transfer"
  from_account: linked_bank_account
  to_account: loan_account
  amount: full_emi_amount
  splits: [
    { label: "Principal", amount: principal_portion, category: "loan_principal" },
    { label: "Interest",  amount: interest_portion,  category: "loan_interest" }
  ]
  recurring_rule_id: rule_id
  loan_id: loan_id
  due_date: original_due_date
  posted_date: actual_payment_date
}
```

---

## Edge Cases

| Scenario                                                    | Handling                                                             |
| ----------------------------------------------------------- | -------------------------------------------------------------------- |
| EMI amount entered manually doesn't match calculated amount | Show warning, allow override, log discrepancy                        |
| Outstanding principal rounds to < ₹1 after last EMI         | Auto-close loan, notify user                                         |
| Prepayment amount exceeds outstanding principal             | Block with validation error                                          |
| Rate change results in EMI higher than user can afford      | No system block — user is informed, they adjust manually             |
| Two devices confirm the same EMI simultaneously             | Idempotency key (`rule_id::due_date`) prevents duplicate transaction |
| Informal loan with no interest — interest fields            | Hidden from form entirely                                            |
