import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";
import type { EntryType } from "@/features/transactions/domain/types";

export type RecurringFrequency =
  | "daily"
  | "weekly"
  | "biweekly"
  | "monthly"
  | "quarterly"
  | "yearly"
  | "custom";

export type RecurringRule = {
  id: string;
  user_id: string;
  account_id: string | null;
  category_id: string | null;
  type: EntryType;
  amount: number | null;
  amount_type?: "fixed" | "variable";
  ledger_action?: "auto_post" | "manual_approval" | "none";
  schedule_kind?:
    | "standard"
    | "notification_only"
    | "loan"
    | "debt"
    | "subscription";
  name?: string;
  anchor_day?: number | null;
  note: string | null;
  frequency: RecurringFrequency;
  custom_interval_days?: number | null;
  notification_message?: string | null;
  linked_entity_type?:
    | "loan"
    | "debt"
    | "subscription"
    | "recurring_rule"
    | null;
  linked_entity_id?: string | null;
  start_date: string;
  end_date: string | null;
  next_due_date: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  is_deleted?: boolean;
  deleted_at?: string | null;
  accounts?: Pick<Account, "id" | "name" | "type"> | null;
  categories?: Pick<Category, "id" | "name" | "icon" | "type" | "color"> | null;
};
