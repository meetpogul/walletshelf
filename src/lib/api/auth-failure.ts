import { NextResponse } from "next/server";

import { isUnreachable } from "@/platform/supabase/reachability";

/** The reply when the caller's sign-in could not be confirmed. */
export function authFailure(error: unknown) {
  const down = isUnreachable(error);

  return NextResponse.json(
    {
      error: down
        ? "The server cannot be reached."
        : "Authentication required.",
    },
    {
      headers: { "Cache-Control": "no-store", Vary: "Cookie" },
      status: down ? 503 : 401,
    },
  );
}
