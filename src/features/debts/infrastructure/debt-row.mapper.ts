import { numberFromNumeric } from "@/platform/supabase/normalize";

import type { Debt, DebtType } from "../domain/types";

export function debtFromRow(row: Record<string, unknown>): Debt {
  return {
    amount: numberFromNumeric(row.amount),
    created_at: String(row.created_at),
    due_date: row.due_date ? String(row.due_date) : null,
    id: String(row.id),
    is_settled: Boolean(row.is_settled),
    note: row.note ? String(row.note) : null,
    person_name: String(row.person_name),
    settled_at: row.settled_at ? String(row.settled_at) : null,
    type: isDebtType(row.type) ? row.type : "i_owe",
    updated_at: String(row.updated_at),
    user_id: String(row.user_id),
  };
}

function isDebtType(value: unknown): value is DebtType {
  return value === "i_owe" || value === "they_owe";
}
