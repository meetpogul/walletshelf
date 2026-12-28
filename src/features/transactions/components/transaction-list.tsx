"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import {
  formatCurrency,
  formatTransactionGroupDate,
} from "@/features/transactions/domain/format";

import { TransactionRow } from "./transaction-row";

import type { Transaction } from "@/features/transactions/domain/types";

const PAGE_SIZE = 25;

type TransactionListProps = {
  transactions: Transaction[];
  compact?: boolean;
};

export function TransactionList({
  transactions,
  compact = false,
}: TransactionListProps) {
  const [limit, setLimit] = React.useState(PAGE_SIZE);

  if (transactions.length === 0) {
    return (
      <Empty
        description="Add one transaction and this becomes useful immediately."
        title="No transactions yet"
      />
    );
  }

  const groups = new Map<string, Transaction[]>();
  for (const transaction of transactions.slice(0, limit)) {
    const key = compact ? "recent" : transaction.date;
    groups.set(key, [...(groups.get(key) ?? []), transaction]);
  }

  return (
    <div
      className="flex flex-col gap-5 select-none"
      data-testid="transaction-list-container"
    >
      {[...groups].map(([date, rows]) => (
        <section className="flex flex-col gap-2" key={date}>
          {compact ? null : (
            <div className="text-muted-foreground flex justify-between px-1 text-xs font-semibold">
              <h2>{formatTransactionGroupDate(date)}</h2>
              <span className="tabular-nums">
                {formatDayTotal(transactions, date)}
              </span>
            </div>
          )}
          <ul className="border-border bg-card divide-border divide-y overflow-hidden rounded-2xl border shadow-sm">
            {rows.map((transaction) => (
              <TransactionRow
                compact={compact}
                key={transaction.id}
                transaction={transaction}
              />
            ))}
          </ul>
        </section>
      ))}

      {transactions.length > limit ? (
        <Button
          className="h-11 w-full max-w-xs self-center rounded-xl font-semibold"
          data-testid="load-more-btn"
          onClick={() => setLimit((current) => current + PAGE_SIZE)}
          variant="outline"
        >
          Load More Transactions
        </Button>
      ) : null}
    </div>
  );
}

// What the day added up to; money moved between your own accounts is left out.
function formatDayTotal(transactions: Transaction[], date: string) {
  const total = transactions.reduce((sum, t) => {
    if (t.date !== date || t.type === "transfer") return sum;

    return sum + (t.type === "income" ? t.amount : -t.amount);
  }, 0);

  return `${total > 0 ? "+" : ""}${formatCurrency(total)}`;
}
