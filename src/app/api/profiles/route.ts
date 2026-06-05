import { getDailyLimit } from "@/features/insights/server/queries";
import { supabaseJson } from "@/lib/api/json";

export function GET() {
  return supabaseJson(async (supabase) => ({
    id: "current",
    daily_limit: await getDailyLimit(supabase),
  }));
}
