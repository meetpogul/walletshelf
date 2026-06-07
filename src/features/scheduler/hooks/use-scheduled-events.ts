"use client";

import { useIndexedListQuery } from "@/lib/query/use-indexed-query";

export function useScheduledEvents() {
  return useIndexedListQuery({
    queryKey: ["scheduled-events"],
    store: "scheduled_events",
    url: "/api/scheduler",
  });
}
