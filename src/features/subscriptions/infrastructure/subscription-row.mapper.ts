import { numberFromNumeric } from "@/platform/supabase/normalize";

import type { AccountType } from "@/features/accounts/domain/types";
import type { CategoryType } from "@/features/categories/domain/types";
import type { BillingCycle, Subscription } from "../domain/types";

export function subscriptionFromRow(
  row: Record<string, unknown>,
): Subscription {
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
    auto_debit: Boolean(row.auto_debit),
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
    cancelled_at: row.cancelled_at ? String(row.cancelled_at) : null,
    created_at: String(row.created_at),
    custom_interval_days:
      row.custom_interval_days === null ||
      row.custom_interval_days === undefined
        ? null
        : Number(row.custom_interval_days),
    foreign_amount:
      row.foreign_amount === null || row.foreign_amount === undefined
        ? null
        : numberFromNumeric(row.foreign_amount),
    foreign_currency:
      row.foreign_currency === "USD" ||
      row.foreign_currency === "CAD" ||
      row.foreign_currency === "EUR"
        ? row.foreign_currency
        : null,
    id: String(row.id),
    is_active: Boolean(row.is_active),
    ledger_action:
      row.ledger_action === "auto_post" ? "auto_post" : "manual_approval",
    last_used_date: row.last_used_date ? String(row.last_used_date) : null,
    name: String(row.name),
    next_renewal_date: String(row.next_renewal_date),
    notes: row.notes ? String(row.notes) : null,
    reminder_days: Number(row.reminder_days ?? 3),
    recurring_rule_id: row.recurring_rule_id
      ? String(row.recurring_rule_id)
      : null,
    status:
      row.status === "cancelled"
        ? "cancelled"
        : row.status === "paused"
          ? "paused"
          : "active",
    trial_end_date: row.trial_end_date ? String(row.trial_end_date) : null,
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
    value === "yearly" ||
    value === "custom"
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
