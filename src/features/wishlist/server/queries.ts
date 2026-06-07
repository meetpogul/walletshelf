import "server-only";

import { createClient } from "@/platform/supabase/server";
import { wishlistItemFromRow } from "../infrastructure/wishlist-row.mapper";

import type { WishlistItem } from "../domain/types";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export async function getWishlistItems(
  supabase: SupabaseClient,
): Promise<WishlistItem[]> {
  const { data, error } = await supabase
    .from("wishlist")
    .select(
      "*, savings_goals(id,name,target_amount,current_amount,is_achieved)",
    )
    .order("is_purchased", { ascending: true })
    .order("priority", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(wishlistItemFromRow);
}
