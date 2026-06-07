import { getRecurringRules } from "@/features/recurring/server/queries";
import { supabaseJson } from "@/lib/api/json";
import { filterRowsSince, getSinceParam } from "@/lib/api/sync";

export function GET(request: Request) {
  const since = getSinceParam(request);

  return supabaseJson(async (supabase) =>
    filterRowsSince(await getRecurringRules(supabase), since),
  );
}
