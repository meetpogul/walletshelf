"use client";

import Link from "next/link";

import { NeedsInternet } from "@/components/ui/needs-internet";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { PwaInstallPrompt } from "@/components/ui/pwa-install-prompt";
import { useAccountBalances } from "@/features/accounts/hooks/use-account-balances";
import { AccountBalances } from "@/features/dashboard/components/account-balances";
import { MonthOverview } from "@/features/dashboard/components/month-overview";
import { QuickActions } from "@/features/dashboard/components/quick-actions";
import { getCategorySpending } from "@/features/dashboard/domain/summary";
import { useDashboard } from "@/features/dashboard/hooks/use-dashboard";
import { TransactionList } from "@/features/transactions/components/transaction-list";
import { formatCurrency } from "@/features/transactions/domain/format";

const RECENT_LIMIT = 5;

export function DashboardView() {
  const { summary, transactions, isLoading } = useDashboard();
  const accounts = useAccountBalances();
  const accountRows = accounts.data ?? [];
  const transactionRows = transactions.data ?? [];

  if (accounts.needsInternet || transactions.needsInternet) {
    return <NeedsInternet reason="first-load" />;
  }

  // Never show a zero balance or an empty list while the data is on its way.
  if (
    isLoading &&
    (accountRows.length === 0 || transactionRows.length === 0) &&
    (accounts.data === undefined || transactions.data === undefined)
  ) {
    return <PageSkeleton variant="dashboard" />;
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-start">
      <div className="flex min-w-0 flex-col gap-5">
        <div>
          <p className="text-muted-foreground text-xs font-semibold">
            {new Date().toLocaleDateString("en-IN", {
              day: "numeric",
              month: "long",
              weekday: "long",
            })}
          </p>
          <h1 className="text-4xl font-bold tracking-tight break-words tabular-nums md:text-5xl">
            {formatCurrency(summary.totalBalance)}
          </h1>
          <p className="text-muted-foreground text-sm">
            Total balance across {accountRows.length} active account
            {accountRows.length === 1 ? "" : "s"}
          </p>
        </div>

        <QuickActions />
        <PwaInstallPrompt variant="button" />
        <AccountBalances accounts={accountRows} />

        <section
          aria-labelledby="recent-heading"
          className="flex flex-col gap-2"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold" id="recent-heading">
              Recent transactions
            </h2>
            <Link
              className="text-primary flex min-h-11 items-center px-1 text-sm font-semibold"
              href="/transactions"
            >
              View all
            </Link>
          </div>
          <TransactionList
            compact
            transactions={transactionRows.slice(0, RECENT_LIMIT)}
          />
        </section>
      </div>

      <MonthOverview
        categories={getCategorySpending(transactionRows, Infinity)}
        expense={summary.monthlyExpense}
        income={summary.monthlyIncome}
      />
    </div>
  );
}
