import type { Transaction } from "./types";

type Filters = {
  categoryId?: string;
  from?: string;
  to?: string;
  type?: string;
};

// "all" and an empty date both mean that filter is off.
export function matchesFilters(row: Transaction, filters: Filters) {
  const { categoryId, from, to, type } = filters;

  return (
    (!type || type === "all" || row.type === type) &&
    (!categoryId || categoryId === "all" || row.category_id === categoryId) &&
    (!from || row.date >= from) &&
    (!to || row.date <= to)
  );
}
