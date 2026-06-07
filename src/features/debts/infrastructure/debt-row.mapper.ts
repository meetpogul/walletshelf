import { numberFromNumeric } from "@/platform/supabase/normalize";

import type {
  Debt,
  DebtEvent,
  DebtEventType,
  DebtLifecycleStatus,
  DebtType,
} from "../domain/types";

export function debtFromRow(row: Record<string, unknown>): Debt {
  return {
    account_id: row.account_id ? String(row.account_id) : null,
    amount: numberFromNumeric(row.amount),
    created_at: String(row.created_at),
    due_date: row.due_date ? String(row.due_date) : null,
    has_interest: Boolean(row.has_interest),
    id: String(row.id),
    is_settled: Boolean(row.is_settled),
    interest_mode:
      row.interest_mode === "compounding"
        ? "compounding"
        : row.interest_mode === "simple"
          ? "simple"
          : null,
    interest_rate:
      row.interest_rate === null || row.interest_rate === undefined
        ? null
        : numberFromNumeric(row.interest_rate),
    net_balance: numberFromNumeric(
      row.net_balance ??
        (row.type === "they_owe" ? row.amount : -Number(row.amount ?? 0)),
    ),
    note: row.note ? String(row.note) : null,
    person_name: String(row.person_name),
    opening_date: String(row.opening_date ?? row.created_at).slice(0, 10),
    recurring_rule_id: row.recurring_rule_id
      ? String(row.recurring_rule_id)
      : null,
    repayment_amount:
      row.repayment_amount === null || row.repayment_amount === undefined
        ? null
        : numberFromNumeric(row.repayment_amount),
    repayment_enabled: Boolean(row.repayment_enabled),
    repayment_frequency:
      row.repayment_frequency === "weekly" ||
      row.repayment_frequency === "custom"
        ? row.repayment_frequency
        : "monthly",
    repayment_interval_days:
      row.repayment_interval_days === null ||
      row.repayment_interval_days === undefined
        ? null
        : Number(row.repayment_interval_days),
    repayment_start_date: row.repayment_start_date
      ? String(row.repayment_start_date)
      : null,
    settled_at: row.settled_at ? String(row.settled_at) : null,
    type: isDebtType(row.type) ? row.type : "i_owe",
    status: isDebtLifecycleStatus(row.status)
      ? row.status
      : Boolean(row.is_settled)
        ? "settled"
        : "active",
    total_given: numberFromNumeric(
      row.event_total_given ?? row.total_given ?? 0,
    ),
    total_received: numberFromNumeric(
      row.event_total_received ?? row.total_received ?? 0,
    ),
    updated_at: String(row.updated_at),
    user_id: String(row.user_id),
  };
}

export function debtEventFromRow(row: Record<string, unknown>): DebtEvent {
  return {
    amount: numberFromNumeric(row.amount),
    balance_effect: numberFromNumeric(row.balance_effect),
    created_at: String(row.created_at),
    debt_id: String(row.debt_id),
    event_date: String(row.event_date),
    event_type: isDebtEventType(row.event_type) ? row.event_type : "adjustment",
    id: String(row.id),
    notes: row.notes ? String(row.notes) : null,
    reduces_side:
      row.reduces_side === "given_side" ||
      row.reduces_side === "received_side" ||
      row.reduces_side === "net"
        ? row.reduces_side
        : null,
    transaction_id: row.transaction_id ? String(row.transaction_id) : null,
    user_id: String(row.user_id),
  };
}

function isDebtType(value: unknown): value is DebtType {
  return value === "i_owe" || value === "they_owe";
}

function isDebtLifecycleStatus(value: unknown): value is DebtLifecycleStatus {
  return value === "active" || value === "settled" || value === "archived";
}

function isDebtEventType(value: unknown): value is DebtEventType {
  return (
    value === "i_gave" ||
    value === "they_gave" ||
    value === "i_repaid" ||
    value === "they_repaid" ||
    value === "settlement" ||
    value === "interest_accrual" ||
    value === "top_up" ||
    value === "adjustment"
  );
}
