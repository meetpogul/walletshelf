import { NextResponse } from "next/server";

import { getSupabaseAndUser } from "@/features/auth/server/session";
import { checkRateLimit } from "@/lib/api/rate-limit";

import type { createClient } from "@/platform/supabase/server";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export async function supabaseJson<TData>(
  load: (supabase: SupabaseClient) => Promise<TData>,
) {
  try {
    const { supabase, userId } = await getSupabaseAndUser();

    // Rate limit check
    const limit = checkRateLimit(userId);
    if (!limit.ok) {
      const retryAfter = Math.ceil((limit.resetAt - Date.now()) / 1000);
      return NextResponse.json(
        { error: "Too many requests" },
        {
          status: 429,
          headers: {
            "Retry-After": String(retryAfter),
            "X-RateLimit-Remaining": "0",
          },
        },
      );
    }

    const data = await load(supabase);

    return NextResponse.json(data, {
      headers: {
        "X-RateLimit-Remaining": String(limit.remaining),
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unauthorized",
      },
      { status: 401 },
    );
  }
}
