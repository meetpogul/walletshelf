import { isAuthRetryableFetchError } from "@supabase/supabase-js";

/** How long the server waits for Supabase before giving up. */
export const SERVER_TIMEOUT_MS = 10_000;

export const timedFetch: typeof fetch = (input, init) => {
  const limit = AbortSignal.timeout(SERVER_TIMEOUT_MS);

  return fetch(input, {
    ...init,
    signal: init?.signal ? AbortSignal.any([init.signal, limit]) : limit,
  });
};

/**
 * True when the sign-in could not be checked at all: no network, a time limit,
 * a server error, or a project that is paused or restricted for its plan.
 */
export function isUnreachable(error: unknown) {
  const status = (error as { status?: number } | null)?.status ?? 0;

  return isAuthRetryableFetchError(error) || status >= 500 || status === 402;
}

/** Asked before leaving the site, so a switched-off provider is said here. */
export async function isGoogleSignInAvailable() {
  try {
    const response = await timedFetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`,
      {
        cache: "no-store",
        headers: {
          apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
        },
      },
    );
    const settings = response.ok ? await response.json() : null;

    return settings?.external?.google === true;
  } catch {
    return false;
  }
}
