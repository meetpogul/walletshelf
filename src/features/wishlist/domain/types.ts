import type { Goal } from "@/features/goals/domain/types";

export type WishlistPriority = "low" | "medium" | "high";

export type WishlistGoalSummary = Pick<
  Goal,
  "id" | "name" | "target_amount" | "current_amount" | "is_achieved"
>;

export type WishlistItem = {
  id: string;
  user_id: string;
  savings_goal_id: string | null;
  name: string;
  amount: number;
  priority: WishlistPriority;
  target_date: string | null;
  url: string | null;
  notes: string | null;
  is_purchased: boolean;
  purchased_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  savings_goals?: WishlistGoalSummary | null;
};
