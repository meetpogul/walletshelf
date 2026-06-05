"use client";

import { useMemo } from "react";

import { getDashboardSummary } from "@/features/dashboard/domain/summary";
import { useAccounts } from "@/features/accounts/hooks/use-accounts";
import { useTransactions } from "@/features/transactions/hooks/use-transactions";

export function useDashboard() {
  const accounts = useAccounts();
  const transactions = useTransactions();

  const summary = useMemo(
    () => getDashboardSummary(accounts.data ?? [], transactions.data ?? []),
    [accounts.data, transactions.data],
  );

  return {
    accounts,
    isLoading: accounts.isLoading || transactions.isLoading,
    summary,
    transactions,
  };
}
