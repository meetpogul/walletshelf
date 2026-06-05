import { getTransactions } from "@/features/transactions/server/queries";
import { supabaseJson } from "@/lib/api/json";
import { filterRowsSince, getSinceParam } from "@/lib/api/sync";

export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const since = getSinceParam(request);

  return supabaseJson(async (supabase) =>
    filterRowsSince(
      await getTransactions(supabase, {
        categoryId: searchParams.get("categoryId") ?? undefined,
        from: searchParams.get("from") ?? undefined,
        limit: numberParam(searchParams.get("limit")),
        since,
        to: searchParams.get("to") ?? undefined,
        type: searchParams.get("type") ?? undefined,
      }),
      since,
    ),
  );
}

function numberParam(value: string | null) {
  return value ? Number(value) : undefined;
}
