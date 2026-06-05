"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { readAll } from "@/platform/indexed-db/crud";
import { useAccounts } from "@/features/accounts/hooks/use-accounts";
import { useCategories } from "@/features/categories/hooks/use-categories";

import {
  useIndexedDetailQuery,
  useIndexedListQuery,
} from "@/lib/query/use-indexed-query";

import type { TransactionFilters } from "./use-transaction-filters";
import type { Transaction } from "../domain/types";

export function useTransactions(filters: TransactionFilters = {}) {
  const query = useMemo(() => {
    const params = new URLSearchParams();

    if (filters.type) params.set("type", filters.type);
    if (filters.categoryId) params.set("categoryId", filters.categoryId);
    if (filters.from) params.set("from", filters.from);
    if (filters.to) params.set("to", filters.to);

    const value = params.toString();

    return value ? `?${value}` : "";
  }, [filters.categoryId, filters.from, filters.to, filters.type]);

  const baseQuery = useIndexedListQuery({
    queryKey: ["transactions", filters],
    store: "transactions",
    url: `/api/transactions${query}`,
  });

  const { data: pendingMutations = [] } = useQuery({
    queryKey: ["_mutation_queue"],
    queryFn: async () => {
      try {
        return await readAll("_mutation_queue");
      } catch {
        return [];
      }
    },
    refetchInterval: 1000,
    networkMode: "always",
  });

  const { data: accountsData = [] } = useAccounts();
  const { data: categoriesData = [] } = useCategories();

  const mergedData = useMemo(() => {
    if (!baseQuery.data) return baseQuery.data;

    let list = [...baseQuery.data];
    const txMutations = pendingMutations.filter(
      (m) => m.store === "transactions",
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
          type: payload.type as "expense" | "income",
          amount: Number(payload.amount),
          note: payload.note || null,
          merchant_name: payload.merchant_name || null,
          date: payload.date,
          time: null,
          payment_method: null,
          savings_goal_id: payload.savings_goal_id || null,
          project_id: payload.project_id || null,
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
          syncPending: true,
        };

        let matchesFilters = true;
        if (filters.type && newTx.type !== filters.type) matchesFilters = false;
        if (filters.categoryId && newTx.category_id !== filters.categoryId)
          matchesFilters = false;
        if (filters.from && newTx.date < filters.from) matchesFilters = false;
        if (filters.to && newTx.date > filters.to) matchesFilters = false;

        if (matchesFilters) {
          list.push(newTx);
        }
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
            type: payload.type as "expense" | "income",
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
            syncPending: true,
          };
        }
      } else if (action === "deleteTransactionAction") {
        const targetId = payload.id;
        list = list.filter((t) => t.id !== targetId);
      }
    }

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

  const { data: pendingMutations = [] } = useQuery({
    queryKey: ["_mutation_queue"],
    queryFn: async () => {
      try {
        return await readAll("_mutation_queue");
      } catch {
        return [];
      }
    },
    refetchInterval: 1000,
    networkMode: "always",
  });

  const { data: accountsData = [] } = useAccounts();
  const { data: categoriesData = [] } = useCategories();

  const mergedData = useMemo(() => {
    const accountsMap = new Map((accountsData || []).map((a) => [a.id, a]));
    const categoriesMap = new Map((categoriesData || []).map((c) => [c.id, c]));

    const txMutations = pendingMutations.filter(
      (m) => m.store === "transactions",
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
          type: payload.type as "expense" | "income",
          amount: Number(payload.amount),
          note: payload.note || null,
          merchant_name: payload.merchant_name || null,
          date: payload.date,
          time: null,
          payment_method: null,
          savings_goal_id: payload.savings_goal_id || null,
          project_id: payload.project_id || null,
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
          syncPending: true,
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
          type: payload.type as "expense" | "income",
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
          syncPending: true,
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
