# Projects Feature

Projects group expense transactions for trips, events, and larger plans.
Spending totals are derived from linked, non-deleted expense transactions and
are not stored on the project row.

## Data Flow

- Routes load project summaries through `server/queries.ts`.
- Components call only project server actions.
- Server actions validate form data and delegate to application use cases.
- Supabase persistence stays inside `infrastructure/`.

## Business Rules

- Project name is required.
- Budget is optional, but must be greater than 0 when present.
- End date must be after start date.
- Archive/resume toggles `is_active` without deleting history.
