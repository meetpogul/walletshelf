"use client";

import { useMemo } from "react";

import { withPendingBalances } from "@/features/accounts/domain/pending-balances";
import { useOutbox } from "@/platform/sync/use-outbox";

import { useAccounts } from "./use-accounts";

// `data` is for display only: edit forms must use the `stored` balances.
export function useAccountBalances() {
  const accounts = useAccounts();
  const outbox = useOutbox();

  const data = useMemo(
    () =>
      accounts.data &&
      withPendingBalances(accounts.data, outbox, accounts.dataUpdatedAt),
    [accounts.data, accounts.dataUpdatedAt, outbox],
  );

  return { ...accounts, data, stored: accounts.data };
}
