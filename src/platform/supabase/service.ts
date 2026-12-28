import "server-only";

import { createClient } from "@supabase/supabase-js";

import { timedFetch } from "./reachability";

/**
 * A client that sees every user's rows. Only for jobs that run with no one
 * signed in, behind their own secret. Null until the key is configured.
 */
export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) return null;

  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { fetch: timedFetch },
  });
}
