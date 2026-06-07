"use client";

import { useIndexedListQuery } from "@/lib/query/use-indexed-query";

export function useFinanceSchedules() {
  return useIndexedListQuery({
    queryKey: ["schedules"],
    store: "recurring_rules",
    url: "/api/schedules",
  });
}

/** @deprecated Use useFinanceSchedules. */
export const useRecurringRules = useFinanceSchedules;
