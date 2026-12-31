import { numberFromNumeric } from "@/platform/supabase/normalize";

import type {
  Notification,
  ScheduledEvent,
  SchedulerRule,
} from "../domain/types";

export function scheduledEventFromRow(
  row: Record<string, unknown>,
): ScheduledEvent {
  const relatedRule = row.recurring_rules as
    | Record<string, unknown>
    | null
    | undefined;

  return {
    action_note: nullableString(row.action_note),
    actual_amount:
      row.actual_amount === null || row.actual_amount === undefined
        ? null
        : numberFromNumeric(row.actual_amount),
    created_at: String(row.created_at),
    due_date: String(row.due_date),
    id: String(row.id),
    idempotency_key: String(row.idempotency_key),
    posted_date: nullableString(row.posted_date),
    recurring_rule_id: String(row.recurring_rule_id),
    rescheduled_from: nullableString(row.rescheduled_from),
    status: row.status as ScheduledEvent["status"],
    transaction_id: nullableString(row.transaction_id),
    updated_at: String(row.updated_at),
    user_id: String(row.user_id),
    rule: relatedRule
      ? {
          account_id: nullableString(relatedRule.account_id),
          amount:
            relatedRule.amount === null || relatedRule.amount === undefined
              ? null
              : numberFromNumeric(relatedRule.amount),
          amount_type:
            relatedRule.amount_type === "variable" ? "variable" : "fixed",
          category_id: nullableString(relatedRule.category_id),
          ledger_action:
            relatedRule.ledger_action === "auto_post" ||
            relatedRule.ledger_action === "none"
              ? relatedRule.ledger_action
              : "manual_approval",
          linked_entity_id: nullableString(relatedRule.linked_entity_id),
          linked_entity_type:
            relatedRule.linked_entity_type as SchedulerRule["linked_entity_type"],
          name: String(relatedRule.name ?? "Scheduled event"),
          schedule_kind: (relatedRule.schedule_kind ??
            "standard") as SchedulerRule["schedule_kind"],
          transaction_type:
            relatedRule.type === "income" ? "income" : "expense",
        }
      : undefined,
  };
}

export function schedulerRuleFromRow(
  row: Record<string, unknown>,
): SchedulerRule {
  return {
    account_id: nullableString(row.account_id),
    amount:
      row.amount === null || row.amount === undefined
        ? null
        : numberFromNumeric(row.amount),
    amount_type: (row.amount_type ?? "fixed") as SchedulerRule["amount_type"],
    anchor_day: row.anchor_day ? Number(row.anchor_day) : null,
    category_id: nullableString(row.category_id),
    custom_interval_days:
      row.custom_interval_days === null ||
      row.custom_interval_days === undefined
        ? null
        : Number(row.custom_interval_days),
    end_date: nullableString(row.end_date),
    frequency: row.frequency as SchedulerRule["frequency"],
    id: String(row.id),
    is_active: Boolean(row.is_active),
    ledger_action: (row.ledger_action ??
      "manual_approval") as SchedulerRule["ledger_action"],
    linked_entity_id: nullableString(row.linked_entity_id),
    linked_entity_type:
      row.linked_entity_type as SchedulerRule["linked_entity_type"],
    name: String(row.name ?? row.note ?? "Scheduled event"),
    next_due_date: String(row.next_due_date),
    note: nullableString(row.note),
    notification_message: nullableString(row.notification_message),
    schedule_kind: (row.schedule_kind ??
      "standard") as SchedulerRule["schedule_kind"],
    transaction_type: row.type === "income" ? "income" : "expense",
    user_id: String(row.user_id),
  };
}

export function notificationFromRow(
  row: Record<string, unknown>,
): Notification {
  return {
    body: String(row.body),
    created_at: String(row.created_at),
    id: String(row.id),
    is_read: Boolean(row.is_read),
    read_at: nullableString(row.read_at),
    related_entity_id: nullableString(row.related_entity_id),
    related_entity_type:
      row.related_entity_type as Notification["related_entity_type"],
    scheduled_event_id: nullableString(row.scheduled_event_id),
    status: row.status as Notification["status"],
    title: String(row.title),
    type: row.type as Notification["type"],
    updated_at: String(row.updated_at),
    user_id: String(row.user_id),
  };
}

export function deviceTokenFromRow(
  row: Record<string, unknown>,
): import("../domain/types").DeviceToken {
  return {
    created_at: String(row.created_at),
    device_name: nullableString(row.device_name),
    device_type:
      row.device_type as import("../domain/types").DeviceToken["device_type"],
    fcm_token: String(row.fcm_token),
    id: String(row.id),
    is_active: Boolean(row.is_active),
    last_refreshed_at: String(row.last_refreshed_at),
    updated_at: String(row.updated_at ?? row.last_refreshed_at),
    user_id: String(row.user_id),
  };
}

function nullableString(value: unknown) {
  return value === null || value === undefined ? null : String(value);
}
