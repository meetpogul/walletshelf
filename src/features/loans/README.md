# Loans Feature

Loans track liabilities, EMI timing, and immutable payment history.

## Data Flow

- Routes read loan summaries from `loan_analytics` and payment history from
  `loan_payments`.
- Components call only loan server actions.
- Server actions validate form data and delegate to application use cases.
- Loan payment orchestration creates a linked transaction, updates account
  balance, and inserts the loan payment through a repository port.

## Business Rules

- Loan principal, interest rate, EMI, and tenure must be greater than zero.
- Payment totals must equal principal, interest, and extra portions.
- Interest-only payments cannot reduce principal.
- Loan payments are immutable in this schema; incorrect payments require a
  future reversal capability.
