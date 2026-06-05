import { z } from "zod";

import { BILLING_CYCLES } from "./constants";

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
  (value) => value === null || !Number.isNaN(new Date(`${value}T00:00:00`).getTime()),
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
    category_id: optionalTextFromForm,
    is_active: checkboxFromForm,
    last_used_date: optionalDateFromForm,
    name: z.string().trim().min(1, "Subscription name is required."),
    next_renewal_date: dateFromForm,
    notes: optionalTextFromForm,
    reminder_days: integerFromForm.refine(
      (value) => value >= 0,
      "Reminder days cannot be negative.",
    ),
    url: optionalUrlFromForm,
  })
  .transform((value) => ({
    accountId: value.account_id,
    amount: value.amount,
    billingCycle: value.billing_cycle,
    categoryId: value.category_id,
    isActive: value.is_active,
    lastUsedDate: value.last_used_date,
    name: value.name.trim(),
    nextRenewalDate: value.next_renewal_date,
    notes: value.notes,
    reminderDays: value.reminder_days,
    url: value.url,
  }));

export type SubscriptionFormValues = z.input<typeof subscriptionFormSchema>;
export type SubscriptionInput = z.output<typeof subscriptionFormSchema>;
