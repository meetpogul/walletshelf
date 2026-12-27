import { NextResponse } from "next/server";

import { createClient } from "@/platform/supabase/server";

/**
 * OAuth callback handler.
 * Supabase redirects here after Google authentication.
 * Exchanges the authorization code for a session, then redirects
 * the user to the app.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeRelativePath(url.searchParams.get("next"));
  const errorParam = url.searchParams.get("error_description");

  // Handle OAuth errors (e.g. user denied access)
  if (errorParam) {
    return NextResponse.redirect(
      new URL(
        `/auth/login?error=${encodeURIComponent(errorParam)}`,
        url.origin,
      ),
    );
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(new URL(next, url.origin));
    }
  }

  return NextResponse.redirect(
    new URL("/auth/login?error=Authentication+failed", url.origin),
  );
}

function safeRelativePath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/dashboard";
  }

  return value;
}
