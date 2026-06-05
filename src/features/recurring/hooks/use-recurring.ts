"use client";

import { useIndexedListQuery } from "@/lib/query/use-indexed-query";

export function useRecurringRules() {
  return useIndexedListQuery({
    queryKey: ["recurring"],
    store: "recurring_rules",
    url: "/api/recurring",
  });
}
