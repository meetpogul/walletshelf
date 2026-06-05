"use client";

import {
  useIndexedDetailQuery,
  useIndexedListQuery,
} from "@/lib/query/use-indexed-query";

import type { GoalDetail } from "../domain/types";

export function useGoals() {
  return useIndexedListQuery({
    queryKey: ["goals"],
    store: "goals",
    url: "/api/goals",
  });
}

export function useGoal(id: string) {
  return useIndexedDetailQuery<GoalDetail, "goals">({
    id,
    queryKey: ["goals", id],
    store: "goals",
    url: `/api/goals/${id}`,
  });
}
