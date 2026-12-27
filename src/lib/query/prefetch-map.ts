/**
 * Maps routes to the React Query keys that should be prefetched
 * when the user is likely to navigate there (hover on desktop,
 * viewport intersection on mobile).
 */
export const ROUTE_PREFETCH_MAP: Record<string, string[][]> = {
  "/dashboard": [["dashboard"], ["accounts"], ["transactions"]],
  "/transactions": [["transactions"], ["categories"], ["accounts"]],
  "/accounts": [["accounts"]],
  "/budgets": [["budgets"]],
  "/planning": [["goals"], ["projects"], ["wishlist"]],
  "/advanced-finance": [
    ["loans"],
    ["debts"],
    ["subscriptions"],
    ["schedules"],
    ["scheduled-events"],
    ["notifications"],
  ],
  "/insights": [["insights"]],
  "/categories": [["categories"]],
  "/settings": [["profiles"]],
};
