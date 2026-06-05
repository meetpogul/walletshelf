"use client";

import { useIndexedListQuery } from "@/lib/query/use-indexed-query";

export function useAccounts() {
  return useIndexedListQuery({
    queryKey: ["accounts"],
    store: "accounts",
    url: "/api/accounts",
  });
}
