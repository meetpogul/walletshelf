import "server-only";

import { createClient } from "@/platform/supabase/server";

import { subscriptionFromRow } from "../infrastructure/subscription-row.mapper";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export async function getSubscriptions(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("subscriptions")
    .select("*, accounts(id,name,type), categories(id,name,icon,type,color)")
    .order("is_active", { ascending: false })
    .order("next_renewal_date", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(subscriptionFromRow);
}
