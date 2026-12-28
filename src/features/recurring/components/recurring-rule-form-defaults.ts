import type { DefaultValues } from "react-hook-form";
import { todayInputValue } from "@/features/transactions/domain/format";
import type { RecurringRule } from "@/features/recurring/domain/types";

import type { RecurringRuleFormValues } from "@/features/recurring/domain/recurring.schema";

export function recurringRuleFormDefaults(
  rule: RecurringRule | undefined,
  defaultAccount: string,
): DefaultValues<RecurringRuleFormValues> {
  return {
    account_id: defaultAccount,
    amount: rule?.amount ? String(rule.amount) : "",
    amount_type: rule?.amount_type ?? "fixed",
    category_id: rule?.category_id ?? "",
    custom_interval_days: rule?.custom_interval_days
      ? String(rule.custom_interval_days)
      : "",
    end_date: rule?.end_date ?? "",
    frequency: rule?.frequency ?? "monthly",
    is_active: rule?.is_active ?? true,
    ledger_action:
      rule?.ledger_action === "auto_post" ? "auto_post" : "manual_approval",
    name: rule?.name ?? "",
    next_due_date: rule?.next_due_date ?? todayInputValue(),
    note: rule?.note ?? "",
    notification_message: rule?.notification_message ?? "",
    schedule_kind:
      rule?.schedule_kind === "notification_only"
        ? "notification_only"
        : "standard",
    start_date: rule?.start_date ?? todayInputValue(),
    type: rule?.type ?? "expense",
  };
}
