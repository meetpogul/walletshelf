"use client";

import { useQuery } from "@tanstack/react-query";

import {
  fetchJson,
  useIndexedDetailQuery,
  useIndexedListQuery,
} from "@/lib/query/use-indexed-query";

import type { LoanDetail, LoanPayment } from "../domain/types";

export function useLoans() {
  return useIndexedListQuery({
    queryKey: ["loans"],
    store: "loans",
    url: "/api/loans",
  });
}

export function useLoanRows() {
  return useIndexedListQuery({
    queryKey: ["loans", "raw"],
    store: "loan_rows",
    url: "/api/loans/raw",
  });
}

export function useLoan(id: string) {
  return useIndexedDetailQuery<LoanDetail, "loans">({
    id,
    queryKey: ["loans", id],
    store: "loans",
    url: `/api/loans/${id}`,
  });
}

export function useLoanPayments(id: string) {
  return useQuery({
    enabled: Boolean(id),
    queryKey: ["loans", id, "payments"],
    queryFn: () => fetchJson<LoanPayment[]>(`/api/loans/${id}/payments`),
  });
}
