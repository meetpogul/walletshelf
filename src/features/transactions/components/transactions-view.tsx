"use client";

import { NeedsInternet } from "@/components/ui/needs-internet";
import * as React from "react";
import { useSearchParams } from "next/navigation";
import { SearchIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { useAccounts } from "@/features/accounts/hooks/use-accounts";
import { useCategories } from "@/features/categories/hooks/use-categories";
import { TransactionFilters } from "@/features/transactions/components/transaction-filters";
import { TransactionList } from "@/features/transactions/components/transaction-list";
import {
  filterHref,
  type Filters,
} from "@/features/transactions/domain/filter";
import { useTransactions } from "@/features/transactions/hooks/use-transactions";

import type { Transaction } from "@/features/transactions/domain/types";

export function TransactionsView() {
  const searchParams = useSearchParams();
  const filters = {
    accountId: searchParams.get("account") ?? undefined,
    categoryId: searchParams.get("category") ?? undefined,
    from: searchParams.get("from") ?? undefined,
    to: searchParams.get("to") ?? undefined,
    type: searchParams.get("type") ?? undefined,
  };
  const [search, setSearch] = React.useState("");
  const categories = useCategories();
  const accounts = useAccounts();
  const transactions = useTransactions(filters);
  const transactionRows = transactions.data ?? [];
  const found = search.trim()
    ? transactionRows.filter((row) => matches(row, search))
    : transactionRows;
  const isFiltered = Object.values(filters).some(
    (value) => value && value !== "all",
  );

  // The address holds the filters, and changing it needs no network.
  const setFilters = (next: Filters) =>
    window.history.replaceState(null, "", filterHref(next));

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
          placeholder="Search name or amount"
          type="search"
          value={search}
        />
      </div>

      <TransactionFilters
        accounts={accounts.data ?? []}
        categories={categories.data ?? []}
        filters={filters}
        onChange={setFilters}
      />

      {transactions.needsInternet ? (
        <NeedsInternet reason="first-load" />
      ) : found.length === 0 && (search.trim() || isFiltered) ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p className="text-muted-foreground text-sm">
            {search.trim()
              ? `Nothing matches “${search.trim()}”.`
              : "No transactions match these filters."}
          </p>
          {isFiltered ? (
            <Button
              onClick={() => setFilters({})}
              type="button"
              variant="outline"
            >
              Clear filters
            </Button>
          ) : null}
        </div>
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
    transaction.amount.toFixed(2),
  ]
    .join(" ")
    .toLowerCase();
  const wanted = search.trim().toLowerCase();

  // "85,000" is how the amount is shown, so it finds 85000 too.
  return (
    text.includes(wanted) || text.includes(wanted.replace(/(\d),(?=\d)/g, "$1"))
  );
}
