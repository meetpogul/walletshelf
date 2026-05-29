# Goals Feature

Savings goals track target-based progress for planned saving. Goal progress is
stored on `savings_goals.current_amount`, but transaction mutations recalculate
that value from linked, non-deleted income transactions to avoid trigger drift.

## Data Flow

- Routes load goals through `server/queries.ts`.
- Components call only this feature's server actions.
- Server actions validate form data and delegate to application use cases.
- Supabase persistence stays inside `infrastructure/`.

## Business Rules

- Goal name is required.
- Target amount must be greater than 0.
- Saved amount cannot be negative.
- Progress bars are clamped to 100%, while text can show over-target progress.
