import { z } from "zod";
import { NextResponse } from "next/server";

import { getTransactions } from "@/features/transactions/server/queries";
import { supabaseJson } from "@/lib/api/json";
import { filterRowsSince } from "@/lib/api/sync";

const transactionsQuerySchema = z.object({
  categoryId: z.string().optional(),
  from: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  limit: z.coerce.number().int().min(1).max(500).optional(),
  since: z.string().datetime().optional(),
  to: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  type: z.enum(["income", "expense", "transfer"]).optional(),
});

export function GET(request: Request) {
  const params = transactionsQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );

  if (!params.success) {
    return NextResponse.json(
      { error: "Invalid transaction filters." },
      {
        headers: { "Cache-Control": "no-store", Vary: "Cookie" },
        status: 400,
      },
    );
  }

  return supabaseJson(async (supabase) =>
    filterRowsSince(
      await getTransactions(supabase, {
        categoryId: params.data.categoryId,
        from: params.data.from,
        limit: params.data.limit,
        since: params.data.since,
        to: params.data.to,
        type: params.data.type,
      }),
      params.data.since ?? null,
    ),
  );
}
