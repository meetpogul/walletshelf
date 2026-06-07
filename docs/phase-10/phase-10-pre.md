# Phase 10 Pre-Research: Unifying Financial Features

This document details the architectural proposal, user requirements, data flows, and edge cases for unifying **Loans**, **Debts**, **Subscriptions**, and **Recurring Rules** under a single core scheduling and ledger framework in the application.

---

## 1. Comparative Overview: Current vs. Unified State

Currently, the four features are implemented as separate modules with inconsistent database schemas and varying levels of ledger integration. The proposed unification maps all of them to two central concepts: **Scheduling (Rules/Templates)** and **Ledger (Transactions)**.

| Feature           | Current State (Separate Modules)                                     | Unified Target State                                                                                           | Ledger Integration                                                                                     |
| :---------------- | :------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------- |
| **Loans**         | Custom payment logs in `loan_payments` creating linked transactions. | Scheduled via a unified `RecurringRule`. EMI payments transfer from bank to loan account with interest splits. | **Yes** (Generates transfers/payments, updates account balance, and reduces loan principal).           |
| **Debts**         | Informal record tracking who owes whom. No ledger impact.            | Represents an informal "Line of Credit" account with a ledger of events (disbursements, repayments).           | **Optional** (Allows logging transactions to keep bank balances accurate while tracking debt balance). |
| **Subscriptions** | Renewal tracker with billing cycles. No transaction records.         | Specialized recurring rules with metadata. Renewal prompts generate ledger entries.                            | **Yes / Optional** (Generates service expense transactions upon approval/notification).                |
| **Recurring**     | Templates that manually generate standard ledger transactions.       | Core scheduling engine supporting standard bills, salary, and notifications.                                   | **Yes** (Generates income/expense transactions on schedule or manual approval).                        |

---

## 2. Proposed Unified Architecture

Instead of duplicate schedulers, all repeating events utilize a single scheduler table. Features like **Loans** and **Subscriptions** store their specific business details in separate entities that link to a base `recurring_rules` schedule.

### Conceptual Class Diagram

```mermaid
classDiagram
    class RecurringRule {
        +id: UUID
        +type: "standard" | "loan" | "subscription" | "debt" | "notification_only"
        +amount_type: "fixed" | "variable"
        +ledger_action: "auto_post" | "manual_approval" | "none"
        +next_due_date: Date
        +frequency: Frequency
        +is_active: Boolean
    }

    class Transaction {
        +id: UUID
        +account_id: UUID
        +amount: Decimal
        +type: "income" | "expense" | "transfer"
        +recurring_rule_id: UUID?
    }

    class Loan {
        +id: UUID
        +principal: Decimal
        +interest_rate: Decimal
        +interest_type: "flat" | "reducing"
        +recurring_rule_id: UUID
    }

    class Debt {
        +id: UUID
        +person_name: String
        +debt_type: "i_owe" | "they_owe"
        +outstanding_balance: Decimal
    }

    class Subscription {
        +id: UUID
        +provider_url: String | null
        +billing_cycle: Cycle
        +recurring_rule_id: UUID
    }

    RecurringRule "1" --> "0..*" Transaction : generates
    Loan "1" --> "1" RecurringRule : scheduling
    Debt "1" --> "0..*" Transaction : linked payments
    Subscription "1" --> "1" RecurringRule : scheduling
```

---

## 3. Detailed Integration & User Flows

### A. Loans (Formal Liabilities)

- **Goal**: Support auto or manual EMI payments, closing/foreclosure/extra payments, and automatic interest calculation that aligns with bank statements.
- **Flow**:
  - An EMI is scheduled via a `RecurringRule` set to `auto_post` or `manual_approval`.
  - Every EMI payment is logged as a transfer from the checking/savings account to the loan account.
  - The system computes the interest portion based on the current outstanding balance and interest type (`flat` or `reducing`), saving it as a split transaction (Principal reduction + Interest expense).
- **Key Edge Cases**:
  - **Floating Interest Rates**: If the bank changes the interest rate, the system must allow updating the rate and recalculated EMIs without altering historical interest splits.
  - **Interest Rounding Discrepancies**: Bank formulas may differ from local calculations by small fractions. The generated ledger transactions must be manually editable during reconciliation.
  - **Overdraft Prevention**: If set to `auto_post` and the linked bank account has insufficient funds, the transaction should still post (reflecting bank overdraft/reality) but trigger a notification.

### B. Debts (Informal Liabilities & Receivables)

- **Goal**: Enable recurring debt repayment schedules, allow top-ups (increasing debt), and link repayments/borrowing directly to the bank statement ledger for accurate reconciliation.
- **The "Debt Account" Paradigm**:
  - Debt is no longer a simple record with one amount. It is a **Debt Account** representing a person (e.g., "John Doe") with a running history of events.
  - **Outstanding Balance** is dynamically calculated: `Outstanding = Sum(Lent/Borrowing Events) - Sum(Repayment Events)`.
- **Flows**:
  - **Recurring Repayments**: John agrees to pay $10,000 monthly. The app schedules a recurring notification.
    - If he pays: You approve, posting a credit transaction to your bank account ledger and reducing John's outstanding debt balance.
    - If he reschedules: You can change the due date for this occurrence.
  - **Increasing Debts (Top-ups)**: If John asks for an additional $5,000, you add a disbursement event (debiting your bank account and increasing his outstanding debt balance) without having to create a separate debt record.
  - **Top-Up Adjustments**: Allow adding positive or negative entries directly to the debt log to increase or decrease the outstanding total.
- **Key Edge Cases**:
  - **Partial Repayments**: If John repays a portion of his monthly installment (e.g., $3,000 instead of $10,000), the app must allow recording a partial payment, posting the $3,000 to the ledger, and updating the schedule without marking the installment as fully paid.
  - **Non-Cash Settlements (Barter/Forgiveness)**: If a debt is settled via a physical item, services, or is forgiven, the user must be able to log a debt-reducing event _without_ posting a transaction to their bank account ledger.
  - **Interest on Informal Loans**: Support charging/paying nominal interest on peer-to-peer loans, accruing interest over time as a debt-increasing event that has no ledger impact.

### C. Subscriptions (Service Renewals)

- **Goal**: Track Netflix, recharges, and SaaS subscriptions as specialized recurring transactions.
- **Flow**:
  - Modeled as `RecurringRules` with extra metadata (`url`, `trial_end_date`).
  - On renewal dates, it prompts the user to verify the transaction amount before posting to the ledger.
- **Key Edge Cases**:
  - **Price Hikes**: Auto-posted transactions can drift from reality if subscription rates change. A "manual verification" step before posting is the safest default.
  - **Free Trials**: Subscriptions with initial free trials need a `trial_end_date` so that the app only schedules notifications and ledger entries after the trial period ends.

### D. Other / General Recurring (Variable Bills & Notifications)

- **Goal**: Support utility bills (electricity, gas) that occur regularly but vary in amount and should not auto-post without confirmation.
- **Flow**:
  - Set `amount_type = "variable"` and `ledger_action = "manual_approval"`.
  - The app sends a notification. The user opens the notification, enters the actual bill amount, selects the account, and confirms to post it to the ledger.
- **Key Edge Cases**:
  - **Skipping Instances**: If a bill is not generated for a cycle (e.g., zero usage), the user must be able to skip the cycle. Skipping advances the schedule to the next period without posting a ledger entry.

---

## 4. General System-Wide Edge Cases

### 1. Bank Reconciliation & Deduplication

If the user imports a bank statement (CSV/API) and the app also has `auto_post` enabled for recurring rules (EMIs, subscriptions, bills), duplicates will occur.

- **Mitigation**: The app needs a deduplication system that matches auto-posted transactions with imported records using:
  - An amount match.
  - A date window (e.g., ±3 days to account for processing delays and weekends).
  - A fuzzy keyword search (e.g., matching a ledger rule `Netflix` with statement description `NETFLIX.COM CARD XXXXX`).

### 2. Offline-First Processing & Multi-Device Sync

Because the database runs offline-first (IndexedDB/Zustand):

- **Delayed Initialization**: If a user does not open the app for several days, the next startup must check for missed schedules and retroactively execute/prompt the user for them.
- **Conflict Prevention**: If a user runs the app on both a phone and a laptop while offline, they should not independently generate duplicate transactions for the same scheduled event. Schedulers must generate a deterministic transaction ID (e.g., `rule_id` + `due_date`) to ensure databases reject duplicates via unique constraints.
