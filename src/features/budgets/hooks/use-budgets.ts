"use client";

import {
  useIndexedDetailQuery,
  useIndexedListQuery,
} from "@/lib/query/use-indexed-query";

import type { BudgetDetail } from "../domain/types";

export function useBudgets() {
  return useIndexedListQuery({
    queryKey: ["budgets"],
    store: "budgets",
    url: "/api/budgets",
  });
}

function fromListRow(row: BudgetDetail): BudgetDetail {
  return row.transactions ? row : { ...row, partial: true, transactions: [] };
}

export function useBudget(id: string) {
  return useIndexedDetailQuery<BudgetDetail, "budgets">({
    fromCache: fromListRow,
    id,
    queryKey: ["budgets", id],
    store: "budgets",
    url: `/api/budgets/${id}`,
  });
}
