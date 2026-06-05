import { getLoanPayments } from "@/features/loans/server/queries";
import { supabaseJson } from "@/lib/api/json";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  return supabaseJson((supabase) => getLoanPayments(supabase, id));
}
