# Debts Feature

Debts track informal liabilities and receivables without creating ledger
transactions.

## Data Flow

- Routes load debts through `server/queries.ts`.
- Components call only debt server actions.
- Server actions validate form data and delegate state changes to use cases.

## Business Rules

- Person name is required.
- Amount must be greater than zero.
- Debt type must be either `i_owe` or `they_owe`.
- Settling a debt records `settled_at`; reopening clears it.
