import { getWishlistItems } from "@/features/wishlist/server/queries";
import { supabaseJson } from "@/lib/api/json";
import { filterRowsSince, getSinceParam } from "@/lib/api/sync";

export function GET(request: Request) {
  const since = getSinceParam(request);

  return supabaseJson(async (supabase) =>
    filterRowsSince(await getWishlistItems(supabase), since),
  );
}
