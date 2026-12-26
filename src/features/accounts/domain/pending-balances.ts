import type { Account } from "./types";
import type { QueuedMutation } from "@/platform/indexed-db/config";

type Entry = {
  account_id: string;
  to_account_id?: string | null;
  amount: number | string;
  type: string;
};

// Shows balances including changes that have not reached the server yet.
// `fetchedAt` is when the accounts were last loaded: a change the server
// applied after that is not part of them either.
export function withPendingBalances(
  accounts: Account[],
  mutations: QueuedMutation[],
  fetchedAt: number,
): Account[] {
  const deltas = new Map<string, number>();
  const move = (accountId: string | null | undefined, amount: number) => {
    const cents = Math.round(amount * 100);
    if (accountId && Number.isFinite(cents)) {
      deltas.set(accountId, (deltas.get(accountId) ?? 0) + cents);
    }
  };
  // `sign` is -1 to take an earlier entry back out.
  const add = (entry: Entry, sign: 1 | -1) => {
    const amount = Number(entry.amount) * sign;
    move(entry.account_id, entry.type === "income" ? amount : -amount);
    if (entry.type === "transfer") move(entry.to_account_id, amount);
  };

  for (const mutation of mutations) {
    if (mutation.store !== "transactions" || !isMissing(mutation, fetchedAt)) {
      continue;
    }

    const { payload, rollbackData } = mutation;
    const previous = rollbackData as Entry | null;

    if (previous) add(previous, -1);
    if (mutation.action !== "deleteTransactionAction") {
      add(payload as unknown as Entry, 1);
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
