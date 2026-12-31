"use client";

import { useMemo } from "react";
import { useAccounts } from "@/features/accounts/hooks/use-accounts";
import { useCategories } from "@/features/categories/hooks/use-categories";
import { useOutbox } from "@/platform/sync/use-outbox";

import {
  useIndexedDetailQuery,
  useIndexedListQuery,
} from "@/lib/query/use-indexed-query";

import type { TransactionFilters } from "./use-transaction-filters";
import { matchesFilters } from "../domain/filter";
import type { Transaction } from "../domain/types";

export function useTransactions(filters: TransactionFilters = {}) {
  // Always the whole list, filtered here: filtering then works offline, and a
  // filtered reply can never replace the full copy kept on the device.
  const baseQuery = useIndexedListQuery({
    queryKey: ["transactions", {}],
    store: "transactions",
    url: "/api/transactions",
  });

  const pendingMutations = useOutbox();

  const { data: accountsData = [] } = useAccounts();
  const { data: categoriesData = [] } = useCategories();

  const mergedData = useMemo(() => {
    if (!baseQuery.data) return baseQuery.data;

    let list = [...baseQuery.data];
    // A refused change is shown in the status bar, not as part of the list.
    const txMutations = pendingMutations.filter(
      (m) => m.store === "transactions" && m.status !== "failed",
    );

    const accountsMap = new Map((accountsData || []).map((a) => [a.id, a]));
    const categoriesMap = new Map((categoriesData || []).map((c) => [c.id, c]));

    const sortedMutations = [...txMutations].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt),
    );

    for (const mutation of sortedMutations) {
      const { action, payload, id: mutationId } = mutation;

      if (action === "createTransactionAction") {
        const account = accountsMap.get(payload.account_id);
        const category = categoriesMap.get(payload.category_id);

        const newTx: Transaction = {
          id: mutationId,
          user_id: "offline-user",
          account_id: payload.account_id,
          category_id: payload.category_id || null,
          type: payload.type as Transaction["type"],
          to_account_id: payload.to_account_id || null,
          amount: Number(payload.amount),
          note: payload.note || null,
          merchant_name: payload.merchant_name || null,
          date: payload.date,
          time: null,
          payment_method: null,
          savings_goal_id: payload.savings_goal_id || null,
          project_id: payload.project_id || null,
          is_adjustment: payload.is_adjustment === "true",
          created_at: mutation.createdAt,
          updated_at: mutation.createdAt,
          deleted_at: null,
          accounts: account
            ? { id: account.id, name: account.name, type: account.type }
            : null,
          categories: category
            ? {
                id: category.id,
                name: category.name,
                icon: category.icon,
                type: category.type,
                color: category.color,
              }
            : null,
          syncPending: mutation.status !== "applied",
        };

        // The server's copy may already be loaded under the same id.
        list = list.filter((t) => t.id !== newTx.id);

        list.push(newTx);
      } else if (action === "updateTransactionAction") {
        const targetId = payload.id;
        const index = list.findIndex((t) => t.id === targetId);
        if (index !== -1) {
          const account = accountsMap.get(payload.account_id);
          const category = categoriesMap.get(payload.category_id);

          list[index] = {
            ...list[index],
            account_id: payload.account_id,
            category_id: payload.category_id || null,
            type: payload.type as Transaction["type"],
            to_account_id: payload.to_account_id || null,
            amount: Number(payload.amount),
            note: payload.note || null,
            merchant_name: payload.merchant_name || null,
            date: payload.date,
            savings_goal_id: payload.savings_goal_id || null,
            project_id: payload.project_id || null,
            accounts: account
              ? { id: account.id, name: account.name, type: account.type }
              : null,
            categories: category
              ? {
                  id: category.id,
                  name: category.name,
                  icon: category.icon,
                  type: category.type,
                  color: category.color,
                }
              : null,
            syncPending: mutation.status !== "applied",
          };
        }
      } else if (action === "deleteTransactionAction") {
        const targetId = payload.id;
        list = list.filter((t) => t.id !== targetId);
      }
    }

    list = list.filter((t) => matchesFilters(t, filters));

    // Name the destination of a transfer for the list.
    list = list.map((t) =>
      t.to_account_id
        ? { ...t, to_accounts: accountsMap.get(t.to_account_id) ?? null }
        : t,
    );

    return list.sort((a, b) => {
      const dateCompare = b.date.localeCompare(a.date);
      if (dateCompare !== 0) return dateCompare;
      return b.created_at.localeCompare(a.created_at);
    });
  }, [baseQuery.data, pendingMutations, accountsData, categoriesData, filters]);

  return { ...baseQuery, data: mergedData };
}

export function useTransaction(id: string) {
  const baseQuery = useIndexedDetailQuery<Transaction, "transactions">({
    id,
    queryKey: ["transactions", id],
    store: "transactions",
    url: `/api/transactions/${id}`,
  });

  const pendingMutations = useOutbox();

  const { data: accountsData = [] } = useAccounts();
  const { data: categoriesData = [] } = useCategories();

  const mergedData = useMemo(() => {
    const accountsMap = new Map((accountsData || []).map((a) => [a.id, a]));
    const categoriesMap = new Map((categoriesData || []).map((c) => [c.id, c]));

    const txMutations = pendingMutations.filter(
      (m) => m.store === "transactions" && m.status !== "failed",
    );
    const sortedMutations = [...txMutations].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt),
    );

    let currentTx = baseQuery.data || null;

    for (const mutation of sortedMutations) {
      const { action, payload, id: mutationId } = mutation;

      if (action === "createTransactionAction" && mutationId === id) {
        const account = accountsMap.get(payload.account_id);
        const category = categoriesMap.get(payload.category_id);

        currentTx = {
          id: mutationId,
          user_id: "offline-user",
          account_id: payload.account_id,
          category_id: payload.category_id || null,
          type: payload.type as Transaction["type"],
          to_account_id: payload.to_account_id || null,
          amount: Number(payload.amount),
          note: payload.note || null,
          merchant_name: payload.merchant_name || null,
          date: payload.date,
          time: null,
          payment_method: null,
          savings_goal_id: payload.savings_goal_id || null,
          project_id: payload.project_id || null,
          is_adjustment: payload.is_adjustment === "true",
          created_at: mutation.createdAt,
          updated_at: mutation.createdAt,
          deleted_at: null,
          accounts: account
            ? { id: account.id, name: account.name, type: account.type }
            : null,
          categories: category
            ? {
                id: category.id,
                name: category.name,
                icon: category.icon,
                type: category.type,
                color: category.color,
              }
            : null,
          syncPending: mutation.status !== "applied",
        };
      } else if (
        currentTx &&
        action === "updateTransactionAction" &&
        payload.id === currentTx.id
      ) {
        const account = accountsMap.get(payload.account_id);
        const category = categoriesMap.get(payload.category_id);

        currentTx = {
          ...currentTx,
          account_id: payload.account_id,
          category_id: payload.category_id || null,
          type: payload.type as Transaction["type"],
          to_account_id: payload.to_account_id || null,
          amount: Number(payload.amount),
          note: payload.note || null,
          merchant_name: payload.merchant_name || null,
          date: payload.date,
          savings_goal_id: payload.savings_goal_id || null,
          project_id: payload.project_id || null,
          accounts: account
            ? { id: account.id, name: account.name, type: account.type }
            : null,
          categories: category
            ? {
                id: category.id,
                name: category.name,
                icon: category.icon,
                type: category.type,
                color: category.color,
              }
            : null,
          syncPending: mutation.status !== "applied",
        };
      } else if (
        currentTx &&
        action === "deleteTransactionAction" &&
        payload.id === currentTx.id
      ) {
        currentTx = null;
      }
    }

    return currentTx;
  }, [baseQuery.data, pendingMutations, accountsData, categoriesData, id]);

  return { ...baseQuery, data: mergedData };
}
