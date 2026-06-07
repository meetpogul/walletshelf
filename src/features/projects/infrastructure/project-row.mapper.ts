import { numberFromNumeric } from "@/platform/supabase/normalize";

import type { Project } from "../domain/types";

export function projectFromRow(row: Record<string, unknown>): Project {
  return {
    budget:
      row.budget === null || row.budget === undefined
        ? null
        : numberFromNumeric(row.budget),
    color: row.color ? String(row.color) : null,
    created_at: String(row.created_at),
    end_date: row.end_date ? String(row.end_date) : null,
    icon: row.icon ? String(row.icon) : null,
    id: String(row.id),
    is_active: Boolean(row.is_active),
    name: String(row.name),
    notes: row.notes ? String(row.notes) : null,
    start_date: row.start_date ? String(row.start_date) : null,
    updated_at: String(row.updated_at),
    user_id: String(row.user_id),
  };
}
