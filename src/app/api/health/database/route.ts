import { NextResponse } from "next/server";

import { createClient } from "@/platform/supabase/server";

// Supabase pauses a free project after a week with little database activity,
// and says a few requests a day are typically enough. vercel.json calls this
// once a day. It reads with no sign-in, so no one's rows come back.
// The one table an anonymous visitor may read.
const TABLE = "categories";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  // Vercel sends this header on its own once CRON_SECRET is set.
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Not allowed." }, { status: 401 });
  }

  const supabase = await createClient();
  const { error } = await supabase.from(TABLE).select("id").limit(1);
  const ok = !error;

  return NextResponse.json(
    { ok },
    { headers: { "Cache-Control": "no-store" }, status: ok ? 200 : 503 },
  );
}
