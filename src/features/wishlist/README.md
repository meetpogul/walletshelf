# Wishlist Feature

Wishlist items keep future purchases lightweight and priority-focused. Items can
optionally link to a savings goal, but they do not create transactions or run
automation.

## Data Flow

- Routes load wishlist rows through `server/queries.ts`.
- Components call only wishlist server actions.
- Server actions validate form data and delegate to application use cases.
- Supabase persistence stays inside `infrastructure/`.

## Business Rules

- Item name is required.
- Amount must be greater than 0.
- Priority must be low, medium, or high.
- Marking purchased sets `purchased_at`; marking unpurchased clears it.
