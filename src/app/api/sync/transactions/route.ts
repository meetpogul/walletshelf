import { NextResponse } from "next/server";
import { z } from "zod";

import { transactionChangeSchema } from "@/features/transactions/domain/change";
import { applyTransactionChange } from "@/features/transactions/server/apply-change";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { createClient } from "@/platform/supabase/server";

import type { TransactionChangeResult } from "@/features/transactions/domain/change";
import { authFailure } from "@/lib/api/auth-failure";

const bodySchema = z.object({
  changes: z.array(transactionChangeSchema).min(1).max(50),
});

function respond(body: object, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store", Vary: "Cookie" },
  });
}

// Cookies authenticate this request, so only accept it from our own pages.
function isSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");

  return Boolean(
    origin && URL.canParse(origin) && new URL(origin).host === host,
  );
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return respond({ error: "Cross-origin request refused." }, 403);
  }

  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (!auth.user) {
    return authFailure(authError);
  }

  // Its own allowance: screen refreshes must never block saving.
  if (!checkRateLimit(`write:${auth.user.id}`).ok) {
    return respond({ error: "Too many requests" }, 429);
  }

  const body = bodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return respond({ error: "Invalid changes." }, 400);
  }

  // In order, one at a time: a later change may depend on an earlier one.
  const results: TransactionChangeResult[] = [];
  for (const change of body.data.changes) {
    const result = await applyTransactionChange(supabase, auth.user.id, change);
    results.push(result);
    if (result.status === "retry") break;
  }

  return respond({ results });
}
