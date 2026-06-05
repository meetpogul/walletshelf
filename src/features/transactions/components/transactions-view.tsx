"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { useAccounts } from "@/features/accounts/hooks/use-accounts";
import { useCategories } from "@/features/categories/hooks/use-categories";
import { useGoals } from "@/features/goals/hooks/use-goals";
import { useProjects } from "@/features/projects/hooks/use-projects";
import { TransactionFilters } from "@/features/transactions/components/transaction-filters";
import { TransactionFormContainer } from "@/features/transactions/components/transaction-form";
import { TransactionList } from "@/features/transactions/components/transaction-list";
import { useTransactions } from "@/features/transactions/hooks/use-transactions";

export function TransactionsView() {
  const searchParams = useSearchParams();
  const filters = {
    categoryId: searchParams.get("category") ?? undefined,
    from: searchParams.get("from") ?? undefined,
    to: searchParams.get("to") ?? undefined,
    type: searchParams.get("type") ?? undefined,
  };
  const accounts = useAccounts();
  const categories = useCategories();
  const goals = useGoals();
  const projects = useProjects();
  const transactions = useTransactions(filters);
  const accountRows = accounts.data ?? [];
  const categoryRows = categories.data ?? [];
  const goalRows = goals.data ?? [];
  const projectRows = projects.data ?? [];
  const transactionRows = transactions.data ?? [];

  if (transactions.isLoading && transactionRows.length === 0) {
    return <PageSkeleton variant="list" />;
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-normal">
              Transactions
            </h1>
            <p className="text-muted-foreground text-sm">
              Scan, filter, and edit your ledger.
            </p>
          </div>
          <Button asChild className="hidden md:inline-flex">
            <Link href="#add-transaction">
              <PlusIcon data-icon="inline-start" />
              Add
            </Link>
          </Button>
        </div>
        <TransactionFilters
          categories={categoryRows}
          categoryId={filters.categoryId}
          from={filters.from}
          to={filters.to}
          type={filters.type}
        />
        <TransactionList transactions={transactionRows} />
      </section>
      <aside id="add-transaction" className="hidden scroll-mt-24 xl:block">
        <Card className="shadow-lg shadow-black/5 xl:sticky xl:top-36">
          <CardHeader>
            <CardTitle className="text-base">Add transaction</CardTitle>
          </CardHeader>
          <CardContent>
            {accountRows.length > 0 ? (
              <TransactionFormContainer
                accounts={accountRows}
                categories={categoryRows}
                goals={goalRows}
                projects={projectRows}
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
      </aside>
    </div>
  );
}
