"use client";

import { useIndexedListQuery } from "@/lib/query/use-indexed-query";

export function useDebts() {
  return useIndexedListQuery({
    queryKey: ["debts"],
    store: "debts",
    url: "/api/debts",
  });
}
