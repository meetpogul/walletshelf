import "server-only";

import { createClient } from "@/platform/supabase/server";

import { debtFromRow } from "../infrastructure/debt-row.mapper";
import { debtEventFromRow } from "../infrastructure/debt-row.mapper";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

// Archived debts are kept for the History view only, not for alerts.
export async function getDebts(
  supabase: SupabaseClient,
  { includeArchived = false }: { includeArchived?: boolean } = {},
) {
  let query = supabase.from("debt_account_balances").select("*");

  query = includeArchived
    ? query.or("is_deleted.eq.false,status.eq.archived")
    : query.eq("is_deleted", false);

  const { data, error } = await query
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
