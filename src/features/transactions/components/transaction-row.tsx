import Link from "next/link";
import {
  ArrowDownLeftIcon,
  ArrowLeftRightIcon,
  ArrowUpRightIcon,
  CloudIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Swipeable } from "@/components/ui/swipeable";
import { formatCurrency } from "@/features/transactions/domain/format";
import { cn } from "@/lib/utils";

import { CategoryIcon } from "@/features/categories/components/category-icon";
import { DeleteTransactionForm } from "./delete-transaction-form";

import type { Transaction } from "@/features/transactions/domain/types";

// Compact rows (the home screen) only open the entry; full rows can also be
// swiped on a phone and have buttons with a mouse or keyboard.
export function TransactionRow({
  transaction,
  compact,
}: {
  transaction: Transaction;
  compact: boolean;
}) {
  const { type } = transaction;
  const editHref = `/transactions?edit=${transaction.id}`;
  const account = transaction.accounts?.name ?? "Account";
  const title =
    type === "transfer"
      ? `${account} → ${transaction.to_accounts?.name ?? "account"}`
      : transaction.merchant_name ||
        transaction.categories?.name ||
        transaction.note ||
        "Transaction";
  // The second line adds what the title does not already say.
  const details = [
    type === "transfer" ? "Transfer" : account,
    transaction.is_adjustment ? "Unaccounted" : transaction.categories?.name,
    transaction.note,
  ].filter(
    (part, i, parts) => part && part !== title && parts.indexOf(part) === i,
  );
  const Icon =
    type === "income"
      ? ArrowDownLeftIcon
      : type === "transfer"
        ? ArrowLeftRightIcon
        : ArrowUpRightIcon;

  const content = (
    <div
      className="hover:bg-muted/40 pointer-events-auto flex min-h-16 items-center gap-3 px-3 py-2.5 transition-colors"
      data-testid={`transaction-item-${transaction.id}`}
    >
      <Link
        className="focus-visible:ring-ring flex min-w-0 flex-1 items-center gap-3 rounded-lg outline-none focus-visible:ring-2"
        href={editHref}
      >
        <span
          aria-hidden="true"
          className="bg-muted flex size-10 shrink-0 items-center justify-center rounded-full"
        >
          {type !== "transfer" && transaction.categories ? (
            <CategoryIcon
              icon={transaction.categories.icon}
              name={transaction.categories.name}
            />
          ) : (
            <Icon className="size-4" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{title}</span>
          <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
            {transaction.syncPending ? (
              <span
                aria-label="Sync Pending"
                className="flex shrink-0 items-center gap-1 font-medium text-warning"
                data-testid="sync-pending-badge"
              >
                <CloudIcon aria-hidden="true" className="size-3" />
                Sync Pending
              </span>
            ) : null}
            <span className="truncate">{details.join(" · ")}</span>
          </span>
        </span>
        <span
          className={cn(
            "shrink-0 text-sm font-bold tabular-nums",
            type === "income" && "text-positive",
            type === "transfer" && "text-muted-foreground",
          )}
        >
          {type === "income" ? "+" : type === "expense" ? "-" : ""}
          {formatCurrency(transaction.amount)}
        </span>
      </Link>

      {compact ? null : (
        <div className="hidden items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100 md:flex">
          <Button asChild className="size-9" size="icon" variant="ghost">
            <Link aria-label="Edit transaction" href={editHref}>
              <PencilIcon className="size-4" />
            </Link>
          </Button>
          <DeleteTransactionForm transaction={transaction}>
            <Button
              aria-label="Delete transaction"
              className="hover:text-destructive size-9"
              size="icon"
              type="submit"
              variant="ghost"
            >
              <Trash2Icon className="size-4" />
            </Button>
          </DeleteTransactionForm>
        </div>
      )}
    </div>
  );

  return (
    <li className="group relative" data-testid="transaction-row">
      <Swipeable
        className="md:pointer-events-none"
        leftAction={
          compact ? undefined : (
            <Link
              aria-label="Edit transaction"
              className="flex size-full items-center justify-center bg-primary text-primary-foreground"
              data-testid={`swipe-edit-${transaction.id}`}
              href={editHref}
            >
              <PencilIcon className="size-4" />
            </Link>
          )
        }
        rightAction={
          compact ? undefined : (
            <DeleteTransactionForm
              className="size-full"
              transaction={transaction}
            >
              <button
                aria-label="Delete transaction"
                className="bg-destructive text-destructive-foreground flex size-full items-center justify-center"
                data-testid={`swipe-delete-${transaction.id}`}
                type="submit"
              >
                <Trash2Icon className="size-4" />
              </button>
            </DeleteTransactionForm>
          )
        }
      >
        {content}
      </Swipeable>
    </li>
  );
}
