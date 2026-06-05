"use client";

import { useIndexedListQuery } from "@/lib/query/use-indexed-query";

export function useSubscriptions() {
  return useIndexedListQuery({
    queryKey: ["subscriptions"],
    store: "subscriptions",
    url: "/api/subscriptions",
  });
}
