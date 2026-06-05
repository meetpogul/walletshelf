import { getTransactionById } from "@/features/transactions/server/queries";
import { supabaseJson } from "@/lib/api/json";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  return supabaseJson((supabase) => getTransactionById(supabase, id));
}
