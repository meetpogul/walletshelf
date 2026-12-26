import type { Transaction } from "@/features/transactions/domain/types";
import type { WishlistItem } from "@/features/wishlist/domain/types";

export type GoalStatus = "active" | "achieved";

export type Goal = {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string | null;
  icon: string | null;
  color: string | null;
  is_achieved: boolean;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
};

export type GoalProgress = {
  percent: number;
  displayPercent: number;
  remaining: number;
  status: GoalStatus;
};

export type GoalDetail = Goal & {
  // Only the saved summary so far; the history is still on the server.
  partial?: boolean;
  progress: GoalProgress;
  transactions: Transaction[];
  wishlistItems: WishlistItem[];
};
