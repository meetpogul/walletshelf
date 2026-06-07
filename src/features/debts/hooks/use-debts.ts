"use client";

import { useQuery } from "@tanstack/react-query";
import { useIndexedListQuery } from "@/lib/query/use-indexed-query";
import { fetchJson } from "@/lib/query/use-indexed-query";

import type { DebtEvent } from "../domain/types";

export function useDebts() {
  return useIndexedListQuery({
    queryKey: ["debts"],
    store: "debts",
    url: "/api/debts",
  });
}

export function useDebtEvents(debtId: string, enabled = true) {
  return useQuery({
    enabled: enabled && Boolean(debtId),
    queryFn: () => fetchJson<DebtEvent[]>(`/api/debts/${debtId}/events`),
    queryKey: ["debts", debtId, "events"],
  });
}
