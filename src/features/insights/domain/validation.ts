import { fieldErrorsFromZod } from "@/shared/application/zod-errors";
import { validErr, validOk } from "@/shared/domain/result";

import {
  notificationSettingsSchema,
  type NotificationSettingsInput,
} from "./insights.schema";

import type { ValidationResult } from "@/shared/domain/result";

const notificationBooleanFields = [
  "budget_alert",
  "daily_limit_alert",
  "debt_reminder",
  "emi_reminder",
  "large_transaction_alert",
  "loan_milestone_alert",
  "low_balance_alert",
  "monthly_report",
  "recurring_reminder",
  "savings_milestone_alert",
  "weekly_digest",
] as const;

const notificationNumberFields = [
  "budget_alert_threshold",
  "debt_reminder_days",
  "emi_reminder_days",
  "large_transaction_amount",
  "recurring_reminder_days",
] as const;

export function validateNotificationSettingsForm(
  formData: FormData,
): ValidationResult<NotificationSettingsInput> {
  const input = Object.fromEntries([
    ...notificationBooleanFields.map((field) => [field, formData.get(field)]),
    ...notificationNumberFields.map((field) => [field, formData.get(field)]),
  ]);
  const parsed = notificationSettingsSchema.safeParse(input);

  if (parsed.success) {
    return validOk(parsed.data);
  }

  return validErr({
    fieldErrors: fieldErrorsFromZod(parsed.error),
    message: "Check the highlighted fields.",
    ok: false,
  });
}
