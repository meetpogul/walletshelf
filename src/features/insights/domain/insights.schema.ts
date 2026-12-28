import { z } from "zod";

import "@/shared/domain/plain-errors";

import { NOTIFICATION_THRESHOLD_LIMITS } from "./constants";

const checkedBoolean = z.preprocess(
  (value) => value === "on" || value === true,
  z.boolean(),
);

const thresholdNumber = (key: keyof typeof NOTIFICATION_THRESHOLD_LIMITS) => {
  const limits = NOTIFICATION_THRESHOLD_LIMITS[key];

  return z.coerce
    .number()
    .finite()
    .refine((value) => value >= limits.min, {
      message: `Enter a value of at least ${limits.min}.`,
    })
    .refine((value) => !("max" in limits) || value <= limits.max, {
      message: "Enter a smaller value.",
    });
};

export const notificationSettingsSchema = z.object({
  budget_alert: checkedBoolean,
  budget_alert_threshold: thresholdNumber("budget_alert_threshold"),
  daily_limit_alert: checkedBoolean,
  debt_reminder: checkedBoolean,
  debt_reminder_days: thresholdNumber("debt_reminder_days"),
  emi_reminder: checkedBoolean,
  emi_reminder_days: thresholdNumber("emi_reminder_days"),
  large_transaction_alert: checkedBoolean,
  large_transaction_amount: z.preprocess(
    (value) => (value === "" || value === null ? null : value),
    thresholdNumber("large_transaction_amount").nullable(),
  ),
  loan_milestone_alert: checkedBoolean,
  low_balance_alert: checkedBoolean,
  monthly_report: checkedBoolean,
  recurring_reminder: checkedBoolean,
  recurring_reminder_days: thresholdNumber("recurring_reminder_days"),
  savings_milestone_alert: checkedBoolean,
  weekly_digest: checkedBoolean,
});

export type NotificationSettingsInput = z.output<
  typeof notificationSettingsSchema
>;
export type NotificationSettingsFormValues = z.input<
  typeof notificationSettingsSchema
>;
