import { numberFromNumeric } from "@/platform/supabase/normalize";

import type { AccountType } from "@/features/accounts/domain/types";
import type { CategoryType } from "@/features/categories/domain/types";
import type { BillingCycle, Subscription } from "../domain/types";

export function subscriptionFromRow(row: Record<string, unknown>): Subscription {
  const account = row.accounts as Record<string, unknown> | null | undefined;
  const category = row.categories as Record<string, unknown> | null | undefined;

  return {
    account_id: row.account_id ? String(row.account_id) : null,
    accounts: account
      ? {
          id: String(account.id),
          name: String(account.name),
          type: isAccountType(account.type) ? account.type : "other",
        }
      : null,
    amount: numberFromNumeric(row.amount),
    billing_cycle: isBillingCycle(row.billing_cycle)
      ? row.billing_cycle
      : "monthly",
    categories: category
      ? {
          color: category.color ? String(category.color) : null,
          icon: category.icon ? String(category.icon) : null,
          id: String(category.id),
          name: String(category.name),
          type: isCategoryType(category.type) ? category.type : "both",
        }
      : null,
    category_id: row.category_id ? String(row.category_id) : null,
    created_at: String(row.created_at),
    id: String(row.id),
    is_active: Boolean(row.is_active),
    last_used_date: row.last_used_date ? String(row.last_used_date) : null,
    name: String(row.name),
    next_renewal_date: String(row.next_renewal_date),
    notes: row.notes ? String(row.notes) : null,
    reminder_days: Number(row.reminder_days ?? 3),
    updated_at: String(row.updated_at),
    url: row.url ? String(row.url) : null,
    user_id: String(row.user_id),
  };
}

function isBillingCycle(value: unknown): value is BillingCycle {
  return (
    value === "weekly" ||
    value === "monthly" ||
    value === "quarterly" ||
    value === "yearly"
  );
}

function isAccountType(value: unknown): value is AccountType {
  return (
    value === "cash" ||
    value === "bank" ||
    value === "credit_card" ||
    value === "upi" ||
    value === "wallet" ||
    value === "other"
  );
}

function isCategoryType(value: unknown): value is CategoryType {
  return value === "income" || value === "expense" || value === "both";
}
