import { getInsightsOverview } from "@/features/insights/server/queries";
import { supabaseJson } from "@/lib/api/json";

export function GET() {
  return supabaseJson((supabase) => getInsightsOverview(supabase));
}
