import { getGoalById } from "@/features/goals/server/queries";
import { supabaseJson } from "@/lib/api/json";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  return supabaseJson((supabase) => getGoalById(supabase, id));
}
