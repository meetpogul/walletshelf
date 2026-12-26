import type { Account } from "./types";
import type { QueuedMutation } from "@/platform/indexed-db/config";

// Shows balances including changes that have not reached the server yet.
// `fetchedAt` is when the accounts were last loaded: a change the server
// applied after that is not part of them either.
export function withPendingBalances(
  accounts: Account[],
  mutations: QueuedMutation[],
  fetchedAt: number,
): Account[] {
  const deltas = new Map<string, number>();
  const add = (accountId: string, type: string, amount: number) => {
    const cents = Math.round(amount * 100) * (type === "income" ? 1 : -1);
    if (accountId && Number.isFinite(cents)) {
      deltas.set(accountId, (deltas.get(accountId) ?? 0) + cents);
    }
  };

  for (const mutation of mutations) {
    if (mutation.store !== "transactions" || !isMissing(mutation, fetchedAt)) {
      continue;
    }

    const { payload, rollbackData } = mutation;
    const previous = rollbackData as {
      account_id: string;
      amount: number;
      type: string;
    } | null;

    if (previous) {
      add(previous.account_id, previous.type, -previous.amount);
    }
    if (mutation.action !== "deleteTransactionAction") {
      add(payload.account_id, payload.type, Number(payload.amount));
    }
  }

  if (deltas.size === 0) {
    return accounts;
  }

  return accounts.map((account) => {
    const delta = deltas.get(account.id);

    return delta
      ? {
          ...account,
          balance: (Math.round(account.balance * 100) + delta) / 100,
        }
      : account;
  });
}

function isMissing(mutation: QueuedMutation, fetchedAt: number) {
  if (mutation.status === "pending") return true;

  return (
    mutation.status === "applied" &&
    Date.parse(mutation.lastAttemptAt ?? "") > fetchedAt
  );
}
