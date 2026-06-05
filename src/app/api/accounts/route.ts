import { supabaseJson } from "@/lib/api/json";
import { filterRowsSince, getSinceParam } from "@/lib/api/sync";
import { getAccounts } from "@/features/accounts/server/queries";

export function GET(request: Request) {
  const since = getSinceParam(request);

  return supabaseJson(async (supabase) =>
    filterRowsSince(await getAccounts(supabase), since),
  );
}
