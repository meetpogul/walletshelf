import { numberFromNumeric } from "@/platform/supabase/normalize";

import type { Goal } from "../domain/types";

export function goalFromRow(row: Record<string, unknown>): Goal {
  return {
    color: row.color ? String(row.color) : null,
    created_at: String(row.created_at),
    current_amount: numberFromNumeric(row.current_amount),
    deadline: row.deadline ? String(row.deadline) : null,
    icon: row.icon ? String(row.icon) : null,
    id: String(row.id),
    is_achieved: Boolean(row.is_achieved),
    name: String(row.name),
    target_amount: numberFromNumeric(row.target_amount),
    updated_at: String(row.updated_at),
    user_id: String(row.user_id),
  };
}
