"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { SearchIcon, SlidersHorizontalIcon } from "lucide-react";

import { Input } from "@/components/ui/input";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { useCategories } from "@/features/categories/hooks/use-categories";
import { TransactionFilters } from "@/features/transactions/components/transaction-filters";
import { TransactionList } from "@/features/transactions/components/transaction-list";
import { useTransactions } from "@/features/transactions/hooks/use-transactions";

import type { Transaction } from "@/features/transactions/domain/types";

export function TransactionsView() {
  const searchParams = useSearchParams();
  const filters = {
    categoryId: searchParams.get("category") ?? undefined,
    from: searchParams.get("from") ?? undefined,
    to: searchParams.get("to") ?? undefined,
    type: searchParams.get("type") ?? undefined,
  };
  const [search, setSearch] = React.useState("");
  const categories = useCategories();
  const transactions = useTransactions(filters);
  const transactionRows = transactions.data ?? [];
  const found = search.trim()
    ? transactionRows.filter((row) => matches(row, search))
    : transactionRows;
  const isFiltered = Object.values(filters).some(
    (value) => value && value !== "all",
  );

  if (transactions.isLoading && transactionRows.length === 0) {
    return <PageSkeleton variant="list" />;
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <h1 className="text-2xl font-semibold">Transactions</h1>

      <div className="relative">
        <SearchIcon
          aria-hidden="true"
          className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
        />
        <Input
          aria-label="Search transactions"
          className="h-11 rounded-xl pl-9"
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search name, category, account or amount"
          type="search"
          value={search}
        />
      </div>

      <details open={isFiltered || undefined}>
        <summary className="text-primary flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
          <SlidersHorizontalIcon aria-hidden="true" className="size-4" />
          Filters{isFiltered ? " (on)" : ""}
        </summary>
        <TransactionFilters
          categories={categories.data ?? []}
          categoryId={filters.categoryId}
          from={filters.from}
          to={filters.to}
          type={filters.type}
        />
      </details>

      {search.trim() && found.length === 0 ? (
        <p className="text-muted-foreground py-8 text-center text-sm">
          Nothing matches “{search.trim()}”.
        </p>
      ) : (
        <TransactionList transactions={found} />
      )}
    </div>
  );
}

function matches(transaction: Transaction, search: string) {
  const text = [
    transaction.merchant_name,
    transaction.note,
    transaction.categories?.name,
    transaction.accounts?.name,
    transaction.to_accounts?.name,
    String(transaction.amount),
  ]
    .join(" ")
    .toLowerCase();

  return text.includes(search.trim().toLowerCase());
}
