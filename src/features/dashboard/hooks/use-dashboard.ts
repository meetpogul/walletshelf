"use client";

import { useMemo } from "react";

import { getDashboardSummary } from "@/features/dashboard/domain/summary";
import { useAccountBalances } from "@/features/accounts/hooks/use-account-balances";
import { useTransactions } from "@/features/transactions/hooks/use-transactions";

export function useDashboard() {
  const accounts = useAccountBalances();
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
