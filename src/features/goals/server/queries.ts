import "server-only";

import { cache } from "react";

import { createClient } from "@/platform/supabase/server";
import { wishlistItemFromRow } from "@/features/wishlist/infrastructure/wishlist-row.mapper";
import { calculateGoalProgress } from "../domain/progress";
import { goalFromRow } from "../infrastructure/goal-row.mapper";

import type { Goal, GoalDetail } from "../domain/types";
import type { Transaction } from "@/features/transactions/domain/types";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export const getGoals = cache(
  async (supabase: SupabaseClient): Promise<Goal[]> => {
    const { data, error } = await supabase
      .from("savings_goals")
      .select("*")
      .order("is_achieved", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return (data ?? []).map(goalFromRow);
  },
);

export async function getGoalById(
  supabase: SupabaseClient,
  goalId: string,
): Promise<GoalDetail> {
  const { data, error } = await supabase
    .from("savings_goals")
    .select("*")
    .eq("id", goalId)
    .single();

  if (error) {
    throw new Error(error.message);
  }

  const goal = goalFromRow(data);
  const [transactions, wishlistItems] = await Promise.all([
    getGoalTransactions(supabase, goalId),
    getGoalWishlistItems(supabase, goalId),
  ]);

  return {
    ...goal,
    progress: calculateGoalProgress(goal),
    transactions,
    wishlistItems,
  };
}

async function getGoalTransactions(
  supabase: SupabaseClient,
  goalId: string,
): Promise<Transaction[]> {
  const { data, error } = await supabase
    .from("transactions")
    .select("*, accounts(id,name,type), categories(id,name,icon,type,color)")
    .eq("savings_goal_id", goalId)
    .is("deleted_at", null)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(normalizeTransaction);
}

async function getGoalWishlistItems(supabase: SupabaseClient, goalId: string) {
  const { data, error } = await supabase
    .from("wishlist")
    .select(
      "*, savings_goals(id,name,target_amount,current_amount,is_achieved)",
    )
    .eq("savings_goal_id", goalId)
    .order("is_purchased", { ascending: true })
    .order("priority", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(wishlistItemFromRow);
}

function normalizeTransaction(
  transaction: Record<string, unknown>,
): Transaction {
  return {
    ...(transaction as Omit<Transaction, "amount">),
    amount: Number(transaction.amount ?? 0),
    project_id: transaction.project_id ? String(transaction.project_id) : null,
    savings_goal_id: transaction.savings_goal_id
      ? String(transaction.savings_goal_id)
      : null,
  };
}
