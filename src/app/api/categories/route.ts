import { getCategories } from "@/features/categories/server/queries";
import { supabaseJson } from "@/lib/api/json";
import { filterRowsSince, getSinceParam } from "@/lib/api/sync";

export function GET(request: Request) {
  const since = getSinceParam(request);

  return supabaseJson(async (supabase) =>
    filterRowsSince(await getCategories(supabase, since), since),
  );
}
