import type { createClient } from "@/platform/supabase/server";
import type { WishlistRepository } from "../application/ports";
import type { WishlistInput } from "../domain/wishlist.schema";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export class SupabaseWishlistRepository implements WishlistRepository {
  constructor(private readonly supabase: SupabaseClient) {}

  async create(input: WishlistInput & { userId: string }) {
    const { error } = await this.supabase.from("wishlist").insert({
      amount: input.amount,
      is_purchased: input.isPurchased,
      name: input.name,
      notes: input.notes,
      priority: input.priority,
      savings_goal_id: input.savingsGoalId,
      target_date: input.targetDate,
      url: input.url,
      user_id: input.userId,
    });

    if (error) {
      throw new Error(error.message);
    }
  }

  async update(itemId: string, input: WishlistInput) {
    const { error } = await this.supabase
      .from("wishlist")
      .update({
        amount: input.amount,
        is_purchased: input.isPurchased,
        name: input.name,
        notes: input.notes,
        priority: input.priority,
        savings_goal_id: input.savingsGoalId,
        target_date: input.targetDate,
        url: input.url,
      })
      .eq("id", itemId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async delete(itemId: string) {
    const { error } = await this.supabase
      .from("wishlist")
      .delete()
      .eq("id", itemId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async setPurchased(
    itemId: string,
    state: { isPurchased: boolean; purchasedAt: string | null },
  ) {
    const { error } = await this.supabase
      .from("wishlist")
      .update({
        is_purchased: state.isPurchased,
        purchased_at: state.purchasedAt,
      })
      .eq("id", itemId);

    if (error) {
      throw new Error(error.message);
    }
  }
}
