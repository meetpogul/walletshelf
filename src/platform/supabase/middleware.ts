import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { DEVICE_USER_COOKIE, DEVICE_USER_COOKIE_OPTIONS } from "./device-user";
import { authFailure } from "@/lib/api/auth-failure";
import { isUnreachable, timedFetch } from "@/platform/supabase/reachability";

// Open to anyone: the landing page, what search engines read, and the daily
// database check, which has its own guard.
const PUBLIC_PATHS = new Set([
  "/",
  "/robots.txt",
  "/sitemap.xml",
  "/opengraph-image",
  "/privacy",
  "/terms",
  "/api/health/database",
  // Vercel's daily job has no sign-in; the route checks CRON_SECRET itself.
  "/api/cron/finance-schedules",
]);

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  // With Fluid compute, don't put this client in a global environment
  // variable. Always create a new one on each request.
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      global: { fetch: timedFetch },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Do not run code between createServerClient and
  // supabase.auth.getClaims(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.

  // IMPORTANT: If you remove getClaims() and you use server-side rendering
  // with the Supabase client, your users may be randomly logged out.
  const { data, error } = await supabase.auth.getClaims();
  const user = data?.claims;

  // The server that checks sign-ins is down: nobody has been signed out. Pages
  // open (they show what the device holds) and every request for data still
  // checks the sign-in itself.
  if (!user && isUnreachable(error)) {
    return request.nextUrl.pathname.startsWith("/api/")
      ? authFailure(error)
      : supabaseResponse;
  }

  if (
    !user &&
    !PUBLIC_PATHS.has(request.nextUrl.pathname) &&
    !request.nextUrl.pathname.startsWith("/login") &&
    !request.nextUrl.pathname.startsWith("/auth")
  ) {
    // An API caller needs a status it can act on, not a login page.
    if (request.nextUrl.pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }

    // no user, potentially respond by redirecting the user to the login page
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    return NextResponse.redirect(url);
  }

  if (user && request.cookies.get(DEVICE_USER_COOKIE)?.value !== user.sub) {
    supabaseResponse.cookies.set(
      DEVICE_USER_COOKIE,
      user.sub,
      DEVICE_USER_COOKIE_OPTIONS,
    );
  }

  // IMPORTANT: You *must* return the supabaseResponse object as it is.
  // If you're creating a new response object with NextResponse.next() make sure to:
  // 1. Pass the request in it, like so:
  //    const myNewResponse = NextResponse.next({ request })
  // 2. Copy over the cookies, like so:
  //    myNewResponse.cookies.setAll(supabaseResponse.cookies.getAll())
  // 3. Change the myNewResponse object to fit your needs, but avoid changing
  //    the cookies!
  // 4. Finally:
  //    return myNewResponse
  // If this is not done, you may be causing the browser and server to go out
  // of sync and terminate the user's session prematurely!

  return supabaseResponse;
}
