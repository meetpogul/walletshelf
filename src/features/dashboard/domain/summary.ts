import type { Account } from "@/features/accounts/domain/types";
import type { Transaction } from "@/features/transactions/domain/types";
import { localDateKey } from "@/features/transactions/domain/format";
import { isOutsideTotals } from "@/features/transactions/domain/lending";

import type { DashboardSummary } from "./types";

export function getDashboardSummary(
  accounts: Account[],
  transactions: Transaction[],
): DashboardSummary {
  const monthKey = localDateKey().slice(0, 7);
  const monthTransactions = transactions.filter(
    (transaction) =>
      transaction.date.startsWith(monthKey) && !isOutsideTotals(transaction),
  );

  return {
    totalBalance: accounts.reduce(
      (total, account) => total + account.balance,
      0,
    ),
    monthlyIncome: monthTransactions
      .filter((transaction) => transaction.type === "income")
      .reduce((total, transaction) => total + transaction.amount, 0),
    monthlyExpense: monthTransactions
      .filter((transaction) => transaction.type === "expense")
      .reduce((total, transaction) => total + transaction.amount, 0),
  };
}

// This month's balance corrections: below zero means money went unrecorded.
export function getUnaccounted(transactions: Transaction[]) {
  const monthKey = localDateKey().slice(0, 7);

  return transactions.reduce(
    (total, { amount, date, is_adjustment, type }) =>
      is_adjustment && date.startsWith(monthKey)
        ? total + (type === "income" ? amount : -amount)
        : total,
    0,
  );
}

// The date of the newest entry, once it is more than a week old.
export function getQuietSince(transactions: Transaction[]) {
  const latest = transactions.reduce(
    (newest, { date }) => (date > newest ? date : newest),
    "",
  );
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

  return latest && latest < localDateKey(weekAgo) ? latest : null;
}

// Where this month's money went, biggest first. Transfers are not spending.
export function getCategorySpending(transactions: Transaction[], limit = 5) {
  const monthKey = localDateKey().slice(0, 7);
  const totals = new Map<
    string,
    { name: string; icon: string; total: number }
  >();

  for (const transaction of transactions) {
    if (transaction.type !== "expense" || isOutsideTotals(transaction))
      continue;
    if (!transaction.date.startsWith(monthKey)) continue;

    const name = transaction.categories?.name ?? "Uncategorized";
    const entry = totals.get(name) ?? {
      name,
      icon: transaction.categories?.icon ?? "",
      total: 0,
    };
    entry.total += transaction.amount;
    totals.set(name, entry);
  }

  return [...totals.values()].sort((a, b) => b.total - a.total).slice(0, limit);
}
