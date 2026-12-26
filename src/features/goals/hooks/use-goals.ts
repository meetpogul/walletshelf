"use client";

import {
  useIndexedDetailQuery,
  useIndexedListQuery,
} from "@/lib/query/use-indexed-query";

import { calculateGoalProgress } from "../domain/progress";

import type { GoalDetail } from "../domain/types";

export function useGoals() {
  return useIndexedListQuery({
    queryKey: ["goals"],
    store: "goals",
    url: "/api/goals",
  });
}

function fromListRow(row: GoalDetail): GoalDetail {
  if (row.transactions) return row;

  return {
    ...row,
    partial: true,
    progress: calculateGoalProgress(row),
    transactions: [],
    wishlistItems: [],
  };
}

export function useGoal(id: string) {
  return useIndexedDetailQuery<GoalDetail, "goals">({
    fromCache: fromListRow,
    id,
    queryKey: ["goals", id],
    store: "goals",
    url: `/api/goals/${id}`,
  });
}
