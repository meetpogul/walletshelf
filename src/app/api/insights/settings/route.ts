import { getNotificationSettings } from "@/features/insights/server/queries";
import { supabaseJson } from "@/lib/api/json";
import { filterOneSince, getSinceParam } from "@/lib/api/sync";

export function GET(request: Request) {
  const since = getSinceParam(request);

  return supabaseJson(async (supabase) =>
    filterOneSince(await getNotificationSettings(supabase), since),
  );
}
