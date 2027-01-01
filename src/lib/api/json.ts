import { NextResponse } from "next/server";

import { NotFoundError } from "@/lib/api/errors";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { createClient } from "@/platform/supabase/server";
import { authFailure } from "@/lib/api/auth-failure";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export async function supabaseJson<TData>(
  load: (supabase: SupabaseClient) => Promise<TData>,
) {
  try {
    const supabase = await createClient();
    const { data: authData, error: authError } = await supabase.auth.getUser();
    const userId = authData.user?.id;

    if (authError || !userId) {
      return authFailure(authError);
    }

    // Rate limit check
    const limit = checkRateLimit(userId);
    if (!limit.ok) {
      const retryAfter = Math.ceil((limit.resetAt - Date.now()) / 1000);
      return NextResponse.json(
        { error: "Too many requests" },
        {
          status: 429,
          headers: {
            "Cache-Control": "no-store",
            "Retry-After": String(retryAfter),
            Vary: "Cookie",
            "X-RateLimit-Remaining": "0",
          },
        },
      );
    }

    const data = await load(supabase);

    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store",
        Vary: "Cookie",
        "X-RateLimit-Remaining": String(limit.remaining),
      },
    });
  } catch (error) {
    // An expected answer, so it is not reported as a fault.
    if (error instanceof NotFoundError) {
      return NextResponse.json(
        { error: "Not found" },
        {
          headers: { "Cache-Control": "no-store", Vary: "Cookie" },
          status: 404,
        },
      );
    }

    console.error("API request failed:", error);
    return NextResponse.json(
      { error: "The request could not be completed." },
      {
        headers: { "Cache-Control": "no-store", Vary: "Cookie" },
        status: 500,
      },
    );
  }
}
