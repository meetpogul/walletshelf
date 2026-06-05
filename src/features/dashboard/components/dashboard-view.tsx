"use client";

import Link from "next/link";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  WalletCardsIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { useAccounts } from "@/features/accounts/hooks/use-accounts";
import { SummaryCard } from "@/features/dashboard/components/summary-card";
import { SpendingAnalyticsCard } from "@/features/dashboard/components/spending-chart";
import { useDashboard } from "@/features/dashboard/hooks/use-dashboard";
import { useCategories } from "@/features/categories/hooks/use-categories";
import { TransactionFormContainer } from "@/features/transactions/components/transaction-form";
import { TransactionList } from "@/features/transactions/components/transaction-list";
import {
  formatCompactCurrency,
  formatCurrency,
} from "@/features/transactions/domain/format";

export function DashboardView() {
  const { summary, transactions, isLoading } = useDashboard();
  const accounts = useAccounts();
  const categories = useCategories();
  const accountRows = accounts.data ?? [];
  const categoryRows = categories.data ?? [];
  const transactionRows = transactions.data ?? [];
  const recentTransactions = transactionRows.slice(0, 6);

  if (isLoading && accountRows.length === 0 && transactionRows.length === 0) {
    return <PageSkeleton variant="dashboard" />;
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <section className="flex flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <p className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">
            {new Date().toLocaleDateString("en-IN", {
              day: "numeric",
              month: "long",
              weekday: "long",
            })}
          </p>
          <h1 className="select-all text-3xl font-bold tracking-tight md:text-5xl">
            {formatCurrency(summary.totalBalance)}
          </h1>
          <p className="text-muted-foreground text-xs">
            Total balance across {accountRows.length} active account
            {accountRows.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="flex select-none flex-col gap-2.5 md:hidden">
          <p className="text-muted-foreground px-1 text-xs font-semibold uppercase tracking-wider">
            Your Accounts
          </p>
          <div className="scrollbar-none -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3">
            {accountRows.length > 0 ? (
              accountRows.map((account) => (
                <div
                  className="bg-card flex w-[170px] shrink-0 snap-center flex-col justify-between rounded-2xl border p-4 shadow-sm"
                  key={account.id}
                >
                  <div>
                    <p className="text-muted-foreground truncate text-[10px] font-medium capitalize">
                      {account.type.replace("_", " ")}
                    </p>
                    <p className="mt-1 truncate text-sm font-semibold">
                      {account.name}
                    </p>
                  </div>
                  <p
                    className={`mt-4 text-base font-bold tabular-nums ${account.balance < 0 ? "text-rose-600" : "text-teal-600"}`}
                  >
                    {formatCurrency(account.balance)}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground px-2 py-4 text-sm">
                No accounts yet.
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <SummaryCard
            detail="Current month"
            icon={<WalletCardsIcon />}
            label="Balance"
            value={formatCompactCurrency(summary.totalBalance)}
          />
          <SummaryCard
            detail="Current month"
            icon={<ArrowDownLeftIcon />}
            label="Income"
            tone="income"
            value={formatCompactCurrency(summary.monthlyIncome)}
          />
          <SummaryCard
            detail="Current month"
            icon={<ArrowUpRightIcon />}
            label="Expense"
            tone="expense"
            value={formatCompactCurrency(summary.monthlyExpense)}
          />
        </div>

        <SpendingAnalyticsCard transactions={transactionRows} />

        <Card className="rounded-2xl shadow-sm shadow-black/5">
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
            <CardTitle className="text-base font-bold">
              Recent transactions
            </CardTitle>
            <Button asChild className="rounded-lg" size="sm" variant="ghost">
              <Link href="/transactions">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <TransactionList compact transactions={recentTransactions} />
          </CardContent>
        </Card>
      </section>

      <aside className="flex flex-col gap-6">
        <Card className="hidden rounded-2xl shadow-lg shadow-black/5 xl:block">
          <CardHeader>
            <CardTitle className="text-base font-bold">
              Add transaction
            </CardTitle>
          </CardHeader>
          <CardContent>
            {accountRows.length > 0 ? (
              <TransactionFormContainer
                accounts={accountRows}
                categories={categoryRows}
              />
            ) : (
              <Empty
                action={
                  <Button asChild size="sm">
                    <Link href="/accounts">Add account</Link>
                  </Button>
                }
                description="Create one account before tracking transactions."
                title="No account yet"
              />
            )}
          </CardContent>
        </Card>

        <Card className="hidden rounded-2xl shadow-sm shadow-black/5 md:block">
          <CardHeader>
            <CardTitle className="text-base font-bold">Accounts</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {accountRows.length > 0 ? (
              accountRows.slice(0, 4).map((account) => (
                <div
                  className="flex items-center justify-between gap-3 rounded-xl border px-3 py-3"
                  key={account.id}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {account.name}
                    </p>
                    <p className="text-muted-foreground mt-0.5 text-xs capitalize">
                      {account.type.replace("_", " ")}
                    </p>
                  </div>
                  <p
                    className={`text-sm font-bold tabular-nums ${account.balance < 0 ? "text-rose-600" : "text-teal-600"}`}
                  >
                    {formatCurrency(account.balance)}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground text-sm">No accounts yet.</p>
            )}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
