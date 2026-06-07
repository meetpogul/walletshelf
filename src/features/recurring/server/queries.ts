import "server-only";

import { createClient } from "@/platform/supabase/server";

import type { RecurringRule } from "../domain/types";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export async function getRecurringRules(
  supabase: SupabaseClient,
): Promise<RecurringRule[]> {
  const { data, error } = await supabase
    .from("recurring_rules")
    .select("*, accounts(id,name,type), categories(id,name,icon,type,color)")
    .in("schedule_kind", ["standard", "notification_only"])
    .eq("is_deleted", false)
    .order("is_active", { ascending: false })
    .order("next_due_date", { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(normalizeRecurringRule);
}

function normalizeRecurringRule(rule: Record<string, unknown>): RecurringRule {
  return {
    ...(rule as RecurringRule),
    account_id: rule.account_id ? String(rule.account_id) : null,
    amount:
      rule.amount === null || rule.amount === undefined
        ? null
        : Number(rule.amount),
    amount_type: rule.amount_type === "variable" ? "variable" : "fixed",
    custom_interval_days:
      rule.custom_interval_days === null ||
      rule.custom_interval_days === undefined
        ? null
        : Number(rule.custom_interval_days),
    ledger_action:
      rule.ledger_action === "auto_post" || rule.ledger_action === "none"
        ? rule.ledger_action
        : "manual_approval",
    linked_entity_id: rule.linked_entity_id
      ? String(rule.linked_entity_id)
      : null,
    linked_entity_type: rule.linked_entity_type
      ? (String(rule.linked_entity_type) as RecurringRule["linked_entity_type"])
      : null,
    name: String(rule.name ?? rule.note ?? "Schedule"),
    notification_message: rule.notification_message
      ? String(rule.notification_message)
      : null,
    schedule_kind:
      rule.schedule_kind === "notification_only"
        ? "notification_only"
        : "standard",
  };
}
