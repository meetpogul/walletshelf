"use client";

import { useIndexedListQuery } from "@/lib/query/use-indexed-query";

export function useFinanceNotifications() {
  return useIndexedListQuery({
    queryKey: ["notifications"],
    store: "notifications",
    url: "/api/notifications",
  });
}
