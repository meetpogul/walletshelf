import type { Transaction } from "./types";

export type Filters = {
  accountId?: string;
  categoryId?: string;
  from?: string;
  to?: string;
  type?: string;
};

// "all" and an empty date both mean that filter is off.
export function matchesFilters(row: Transaction, filters: Filters) {
  const { accountId, categoryId, from, to, type } = filters;

  return (
    (!type || type === "all" || row.type === type) &&
    (!categoryId || categoryId === "all" || row.category_id === categoryId) &&
    // A transfer belongs to the account it left and the one it reached.
    (!accountId ||
      row.account_id === accountId ||
      row.to_account_id === accountId) &&
    (!from || row.date >= from) &&
    (!to || row.date <= to)
  );
}

// The list's address with these filters.
export function filterHref({ accountId, categoryId, from, to, type }: Filters) {
  const params = new URLSearchParams();
  if (type && type !== "all") params.set("type", type);
  if (categoryId && categoryId !== "all") params.set("category", categoryId);
  if (accountId) params.set("account", accountId);
  if (from) params.set("from", from);
  if (to) params.set("to", to);
  const query = params.toString();

  return query ? `/transactions?${query}` : "/transactions";
}
