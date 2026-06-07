import "server-only";

import { createClient } from "@/platform/supabase/server";

import { debtFromRow } from "../infrastructure/debt-row.mapper";
import { debtEventFromRow } from "../infrastructure/debt-row.mapper";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export async function getDebts(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("debt_account_balances")
    .select("*")
    .eq("is_deleted", false)
    .order("is_settled", { ascending: true })
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(debtFromRow);
}

export async function getDebtEvents(supabase: SupabaseClient, debtId: string) {
  const { data, error } = await supabase
    .from("debt_events")
    .select("*")
    .eq("debt_id", debtId)
    .eq("is_deleted", false)
    .order("event_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(debtEventFromRow);
}
