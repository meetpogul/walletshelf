import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";

export type BillingCycle =
  | "weekly"
  | "monthly"
  | "quarterly"
  | "yearly"
  | "custom";
export type SubscriptionStatus = "active" | "paused" | "cancelled";

export type Subscription = {
  id: string;
  user_id: string;
  recurring_rule_id?: string | null;
  account_id: string | null;
  category_id: string | null;
  name: string;
  amount: number;
  auto_debit?: boolean;
  billing_cycle: BillingCycle;
  next_renewal_date: string;
  custom_interval_days?: number | null;
  foreign_currency?: "USD" | "CAD" | "EUR" | null;
  foreign_amount?: number | null;
  trial_end_date?: string | null;
  ledger_action?: "manual_approval" | "auto_post";
  status?: SubscriptionStatus;
  cancelled_at?: string | null;
  last_used_date: string | null;
  reminder_days: number;
  url: string | null;
  notes: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
  accounts?: Pick<Account, "id" | "name" | "type"> | null;
  categories?: Pick<Category, "id" | "name" | "type" | "color" | "icon"> | null;
};
