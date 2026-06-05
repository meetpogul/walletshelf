import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";

export type BillingCycle = "weekly" | "monthly" | "quarterly" | "yearly";
export type SubscriptionStatus = "active" | "paused";

export type Subscription = {
  id: string;
  user_id: string;
  account_id: string | null;
  category_id: string | null;
  name: string;
  amount: number;
  billing_cycle: BillingCycle;
  next_renewal_date: string;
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
