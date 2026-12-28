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
  const next = sameSiteUrl(url.searchParams.get("next"), url.origin);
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
      return NextResponse.redirect(next);
    }

    // Started in another browser, as when the confirmation email is opened on a
    // phone: the address is confirmed, only this browser cannot sign in by itself.
    if (error.code === "pkce_code_verifier_not_found") {
      return NextResponse.redirect(
        new URL("/auth/login?error=other-browser", url.origin),
      );
    }
  }

  return NextResponse.redirect(
    new URL("/auth/login?error=Authentication+failed", url.origin),
  );
}

// Where to go after sign-in, never off this site. Checking the text is not
// enough: browsers read "/\\host" and "/<tab>/host" as another site.
function sameSiteUrl(value: string | null, origin: string) {
  const home = new URL("/dashboard", origin);
  if (!value) return home;

  const target = new URL(value, origin);
  return target.origin === origin ? target : home;
}
