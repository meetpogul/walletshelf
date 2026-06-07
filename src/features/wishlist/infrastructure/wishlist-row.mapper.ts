import { numberFromNumeric } from "@/platform/supabase/normalize";

import type { WishlistItem, WishlistPriority } from "../domain/types";

export function wishlistItemFromRow(
  row: Record<string, unknown>,
): WishlistItem {
  const joinedGoal = row.savings_goals as
    | Record<string, unknown>
    | null
    | undefined;

  return {
    amount: numberFromNumeric(row.amount),
    created_at: String(row.created_at),
    id: String(row.id),
    is_purchased: Boolean(row.is_purchased),
    name: String(row.name),
    notes: row.notes ? String(row.notes) : null,
    priority: isWishlistPriority(row.priority) ? row.priority : "medium",
    purchased_at: row.purchased_at ? String(row.purchased_at) : null,
    savings_goal_id: row.savings_goal_id ? String(row.savings_goal_id) : null,
    savings_goals: joinedGoal
      ? {
          current_amount: numberFromNumeric(joinedGoal.current_amount),
          id: String(joinedGoal.id),
          is_achieved: Boolean(joinedGoal.is_achieved),
          name: String(joinedGoal.name),
          target_amount: numberFromNumeric(joinedGoal.target_amount),
        }
      : null,
    target_date: row.target_date ? String(row.target_date) : null,
    updated_at: String(row.updated_at),
    url: row.url ? String(row.url) : null,
    user_id: String(row.user_id),
  };
}

function isWishlistPriority(value: unknown): value is WishlistPriority {
  return value === "low" || value === "medium" || value === "high";
}
