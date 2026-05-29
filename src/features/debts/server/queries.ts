import "server-only";

import { createClient } from "@/platform/supabase/server";

import { debtFromRow } from "../infrastructure/debt-row.mapper";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export async function getDebts(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("debts")
    .select("*")
    .order("is_settled", { ascending: true })
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(debtFromRow);
}
