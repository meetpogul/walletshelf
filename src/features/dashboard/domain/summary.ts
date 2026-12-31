import type { Account } from "@/features/accounts/domain/types";
import type { Transaction } from "@/features/transactions/domain/types";
import { localDateKey } from "@/features/transactions/domain/format";
import { isLending } from "@/features/transactions/domain/lending";

import type { DashboardSummary } from "./types";

export function getDashboardSummary(
  accounts: Account[],
  transactions: Transaction[],
): DashboardSummary {
  const monthKey = localDateKey().slice(0, 7);
  const monthTransactions = transactions.filter(
    (transaction) =>
      transaction.date.startsWith(monthKey) && !isLending(transaction),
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

// Where this month's money went, biggest first. Transfers are not spending.
export function getCategorySpending(transactions: Transaction[], limit = 5) {
  const monthKey = localDateKey().slice(0, 7);
  const totals = new Map<
    string,
    { name: string; icon: string; total: number }
  >();

  for (const transaction of transactions) {
    if (transaction.type !== "expense" || isLending(transaction)) continue;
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
