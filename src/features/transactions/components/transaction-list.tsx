"use client";

import Link from "next/link";
import * as React from "react";
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  PencilIcon,
  Trash2Icon,
  CloudIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { OfflineActionForm } from "@/components/ui/offline-action-form";
import { Swipeable } from "@/components/ui/swipeable";
import { deleteTransactionAction } from "@/features/transactions/server/actions";
import {
  formatCurrency,
  formatTransactionGroupDate,
} from "@/features/transactions/domain/format";
import { cn } from "@/lib/utils";

import type { Transaction } from "@/features/transactions/domain/types";

type TransactionListProps = {
  transactions: Transaction[];
  compact?: boolean;
};

export function TransactionList({
  transactions,
  compact = false,
}: TransactionListProps) {
  const [limit, setLimit] = React.useState(25);

  const displayedTransactions = React.useMemo(() => {
    return transactions.slice(0, limit);
  }, [transactions, limit]);

  if (transactions.length === 0) {
    return (
      <Empty
        description="Add one transaction and this becomes useful immediately."
        title="No transactions yet"
      />
    );
  }

  const hasMore = transactions.length > limit;

  // Group by date
  const groups = displayedTransactions.reduce<Record<string, Transaction[]>>(
    (grouped, transaction) => {
      grouped[transaction.date] ??= [];
      grouped[transaction.date].push(transaction);
      return grouped;
    },
    {},
  );

  return (
    <div
      className="flex flex-col gap-5 select-none"
      data-testid="transaction-list-container"
    >
      <div className="flex flex-col gap-5">
        {Object.entries(groups).map(([date, rows]) => (
          <section className="flex flex-col gap-2" key={date}>
            {!compact ? (
              <p className="text-muted-foreground text-xs font-semibold uppercase tracking-normal px-1">
                {formatTransactionGroupDate(date)}
              </p>
            ) : null}
            <div className="border-border/80 bg-card overflow-hidden rounded-2xl border shadow-sm shadow-black/5 divide-y divide-border/60">
              {rows.map((transaction) => {
                const isIncome = transaction.type === "income";
                const Icon = isIncome ? ArrowDownLeftIcon : ArrowUpRightIcon;

                // Edit action button for swipe reveal (mobile)
                const leftSwipeAction = (
                  <Link
                    href={`/transactions/${transaction.id}/edit`}
                    className="flex size-full items-center justify-center bg-blue-600 text-white"
                    aria-label="Edit transaction"
                    data-testid={`swipe-edit-${transaction.id}`}
                  >
                    <PencilIcon className="size-4" />
                  </Link>
                );

                // Delete action button for swipe reveal (mobile)
                const rightSwipeAction = (
                  <OfflineActionForm
                    action={deleteTransactionAction}
                    actionName="deleteTransactionAction"
                    className="size-full"
                    invalidateKeys={[
                      ["accounts"],
                      ["budgets"],
                      ["dashboard"],
                      ["goals"],
                      ["insights"],
                      ["projects"],
                      ["transactions"],
                    ]}
                    store="transactions"
                  >
                    <input name="id" type="hidden" value={transaction.id} />
                    <button
                      type="submit"
                      className="flex size-full items-center justify-center bg-destructive text-destructive-foreground outline-none"
                      aria-label="Delete transaction"
                      data-testid={`swipe-delete-${transaction.id}`}
                    >
                      <Trash2Icon className="size-4" />
                    </button>
                  </OfflineActionForm>
                );

                return (
                  <div
                    key={transaction.id}
                    className="relative group"
                    data-testid="transaction-row"
                  >
                    <Swipeable
                      leftAction={!compact ? leftSwipeAction : undefined}
                      rightAction={!compact ? rightSwipeAction : undefined}
                      className="md:pointer-events-none"
                    >
                      <div
                        className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-muted/40 transition-colors pointer-events-auto"
                        data-testid={`transaction-item-${transaction.id}`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div
                            className={cn(
                              "bg-secondary text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-xl",
                              isIncome && "bg-teal-600/10 text-teal-600",
                            )}
                          >
                            <Icon className="size-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {transaction.merchant_name ||
                                transaction.note ||
                                transaction.categories?.name ||
                                "Transaction"}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5 min-w-0 text-muted-foreground text-xs leading-none">
                              <span className="truncate max-w-[100px] sm:max-w-none font-medium">
                                {transaction.accounts?.name ?? "Account"}
                              </span>
                              <span className="text-muted-foreground/30 select-none">
                                •
                              </span>
                              {transaction.categories?.name ? (
                                <>
                                  <Badge className="inline-flex text-[9px] px-1.5 py-0 rounded bg-secondary text-secondary-foreground shrink-0 font-medium scale-95 origin-left">
                                    {transaction.categories.name}
                                  </Badge>
                                  <span className="text-muted-foreground/30 select-none">
                                    •
                                  </span>
                                </>
                              ) : null}
                              {transaction.syncPending && (
                                <>
                                  <Badge
                                    data-testid="sync-pending-badge"
                                    className="sync-pending border border-yellow-500/50 text-yellow-600 dark:text-yellow-400 gap-1 bg-yellow-500/5 text-[9px] px-1.5 py-0 rounded shrink-0 font-medium scale-95 origin-left"
                                    aria-label="Sync Pending"
                                  >
                                    <CloudIcon className="size-2.5 animate-pulse" />
                                    Sync Pending
                                  </Badge>
                                  <span className="text-muted-foreground/30 select-none">
                                    •
                                  </span>
                                </>
                              )}
                              <span className="truncate max-w-[120px] sm:max-w-none">
                                {transaction.note ?? transaction.date}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <p
                            className={cn(
                              "text-sm font-bold tabular-nums text-right",
                              isIncome ? "text-teal-600" : "text-foreground",
                            )}
                          >
                            {isIncome ? "+" : "-"}
                            {formatCurrency(transaction.amount)}
                          </p>

                          {/* Desktop edit/delete trigger icons on hover */}
                          {!compact && (
                            <div className="hidden md:flex items-center gap-1 pl-2 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                              <Button
                                asChild
                                size="icon"
                                variant="ghost"
                                className="size-8 rounded-lg"
                              >
                                <Link
                                  aria-label="Edit transaction"
                                  href={`/transactions/${transaction.id}/edit`}
                                >
                                  <PencilIcon className="size-3.5" />
                                </Link>
                              </Button>
                              <OfflineActionForm
                                action={deleteTransactionAction}
                                actionName="deleteTransactionAction"
                                invalidateKeys={[
                                  ["accounts"],
                                  ["budgets"],
                                  ["dashboard"],
                                  ["goals"],
                                  ["insights"],
                                  ["projects"],
                                  ["transactions"],
                                ]}
                                store="transactions"
                              >
                                <input
                                  name="id"
                                  type="hidden"
                                  value={transaction.id}
                                />
                                <Button
                                  aria-label="Delete transaction"
                                  size="icon"
                                  type="submit"
                                  variant="ghost"
                                  className="size-8 rounded-lg hover:text-destructive"
                                >
                                  <Trash2Icon className="size-3.5" />
                                </Button>
                              </OfflineActionForm>
                            </div>
                          )}
                        </div>
                      </div>
                    </Swipeable>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Pagination Load More Button */}
      {hasMore && (
        <div className="flex justify-center pt-2">
          <Button
            variant="outline"
            onClick={() => setLimit((prev) => prev + 25)}
            className="w-full max-w-xs active:scale-95 transition-transform font-semibold text-xs h-10 rounded-xl"
            data-testid="load-more-btn"
          >
            Load More Transactions
          </Button>
        </div>
      )}
    </div>
  );
}
