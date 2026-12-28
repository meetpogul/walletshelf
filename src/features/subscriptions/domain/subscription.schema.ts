import { z } from "zod";

import "@/shared/domain/plain-errors";

import { BILLING_CYCLES, FOREIGN_CURRENCIES } from "./constants";

export const amountFromForm = z.preprocess((value) => {
  if (typeof value !== "string") {
    return value;
  }

  return Number(value.replace(/,/g, ""));
}, z.number().finite());

export const integerFromForm = z.preprocess((value) => {
  if (typeof value !== "string") {
    return value;
  }

  return Number(value);
}, z.number().int());

export const optionalTextFromForm = z.preprocess((value) => {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : null;
}, z.string().nullable());

export const optionalUrlFromForm = optionalTextFromForm.refine(
  (value) => value === null || z.string().url().safeParse(value).success,
  "Enter a valid URL.",
);

export const dateFromForm = z
  .string()
  .min(1, "Choose a valid date.")
  .refine(
    (value) => !Number.isNaN(new Date(`${value}T00:00:00`).getTime()),
    "Choose a valid date.",
  );

export const optionalDateFromForm = optionalTextFromForm.refine(
  (value) =>
    value === null || !Number.isNaN(new Date(`${value}T00:00:00`).getTime()),
  "Choose a valid date.",
);

export const checkboxFromForm = z.preprocess((value) => {
  if (typeof value === "boolean") {
    return value;
  }

  return value === "on" || value === "true";
}, z.boolean());

export const subscriptionFormSchema = z
  .object({
    account_id: optionalTextFromForm,
    amount: amountFromForm.refine((value) => value > 0, {
      message: "Enter an amount greater than 0.",
    }),
    billing_cycle: z.enum(BILLING_CYCLES, "Choose a valid billing cycle."),
    auto_debit: checkboxFromForm,
    category_id: optionalTextFromForm,
    custom_interval_days: z.preprocess((value) => {
      if (typeof value !== "string") return value ?? null;
      return value.trim() ? Number(value) : null;
    }, z.number().int().positive().nullable()),
    foreign_currency: z.enum(FOREIGN_CURRENCIES).nullable().or(z.literal("")),
    foreign_amount: z.preprocess((value) => {
      if (typeof value !== "string") return value ?? null;
      return value.trim() ? Number(value.replace(/,/g, "")) : null;
    }, z.number().finite().positive().nullable()),
    is_foreign: checkboxFromForm,
    is_active: checkboxFromForm,
    ledger_action: z.enum(["manual_approval", "auto_post"]),
    last_used_date: optionalDateFromForm,
    name: z.string().trim().min(1, "Subscription name is required."),
    next_renewal_date: dateFromForm,
    notes: optionalTextFromForm,
    reminder_days: integerFromForm.refine(
      (value) => value >= 0,
      "Reminder days cannot be negative.",
    ),
    url: optionalUrlFromForm,
    trial_end_date: optionalDateFromForm,
  })
  .superRefine((value, ctx) => {
    if (!value.account_id) {
      ctx.addIssue({
        code: "custom",
        input: value.account_id,
        message: "Choose an account.",
        path: ["account_id"],
      });
    }
    if (value.billing_cycle === "custom" && !value.custom_interval_days) {
      ctx.addIssue({
        code: "custom",
        input: value.custom_interval_days,
        message: "Enter the custom interval.",
        path: ["custom_interval_days"],
      });
    }
    if (
      value.is_foreign &&
      (!value.foreign_currency || !value.foreign_amount)
    ) {
      ctx.addIssue({
        code: "custom",
        input: value.foreign_amount,
        message: "Choose a currency and enter the foreign amount.",
        path: ["foreign_amount"],
      });
    }
    if (value.is_foreign && value.ledger_action === "auto_post") {
      ctx.addIssue({
        code: "custom",
        input: value.ledger_action,
        message: "Foreign currency renewals require amount confirmation.",
        path: ["ledger_action"],
      });
    }
    if (
      value.trial_end_date &&
      value.trial_end_date > value.next_renewal_date
    ) {
      ctx.addIssue({
        code: "custom",
        input: value.trial_end_date,
        message: "Trial end must be on or before the first billing date.",
        path: ["trial_end_date"],
      });
    }
  })
  .transform((value) => ({
    accountId: value.account_id,
    amount: value.amount,
    autoDebit: value.auto_debit,
    billingCycle: value.billing_cycle,
    categoryId: value.category_id,
    customIntervalDays:
      value.billing_cycle === "custom" ? value.custom_interval_days : null,
    foreignAmount: value.is_foreign ? value.foreign_amount : null,
    foreignCurrency: value.is_foreign ? value.foreign_currency || null : null,
    isActive: value.is_active,
    ledgerAction: value.ledger_action,
    lastUsedDate: value.last_used_date,
    name: value.name.trim(),
    nextRenewalDate: value.next_renewal_date,
    notes: value.notes,
    reminderDays: value.reminder_days,
    trialEndDate: value.trial_end_date,
    url: value.url,
  }));

export type SubscriptionFormValues = z.input<typeof subscriptionFormSchema>;
export type SubscriptionInput = z.output<typeof subscriptionFormSchema>;
