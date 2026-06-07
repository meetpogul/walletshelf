import { getDebtEvents } from "@/features/debts/server/queries";
import { supabaseJson } from "@/lib/api/json";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return supabaseJson((supabase) => getDebtEvents(supabase, id));
}
