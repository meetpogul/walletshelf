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

export function useBudget(id: string) {
  return useIndexedDetailQuery<BudgetDetail, "budgets">({
    id,
    queryKey: ["budgets", id],
    store: "budgets",
    url: `/api/budgets/${id}`,
  });
}
