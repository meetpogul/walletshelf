import { z } from "zod";

import "@/shared/domain/plain-errors";

import { ENTRY_TYPES } from "@/features/transactions/domain/constants";

import {
  RECURRING_FREQUENCIES,
  SCHEDULE_AMOUNT_TYPES,
  SCHEDULE_KINDS,
  SCHEDULE_LEDGER_ACTIONS,
} from "./constants";

export const optionalAmountFromForm = z.preprocess((value) => {
  if (typeof value !== "string") {
    return value ?? null;
  }

  const normalized = value.replace(/,/g, "").trim();
  return normalized.length > 0 ? Number(normalized) : null;
}, z.number().finite().positive().nullable());

export const optionalIntegerFromForm = z.preprocess((value) => {
  if (typeof value !== "string") {
    return value ?? null;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? Number(normalized) : null;
}, z.number().int().positive().nullable());

export const optionalTextFromForm = z.preprocess((value) => {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : null;
}, z.string().nullable());

export const dateFromForm = z
  .string()
  .min(1, "Choose a valid date.")
  .refine(
    (value) => !Number.isNaN(new Date(`${value}T00:00:00`).getTime()),
    "Choose a valid date.",
  );

export const checkboxFromForm = z.preprocess((value) => {
  if (typeof value === "boolean") {
    return value;
  }

  return value === "on" || value === "true";
}, z.boolean());

export const recurringRuleFormSchema = z
  .object({
    schedule_kind: z.enum(SCHEDULE_KINDS),
    name: z.string().trim().min(1, "Schedule name is required."),
    type: z.enum(ENTRY_TYPES, "Choose income or expense."),
    amount_type: z.enum(SCHEDULE_AMOUNT_TYPES),
    amount: optionalAmountFromForm,
    ledger_action: z.enum(SCHEDULE_LEDGER_ACTIONS),
    account_id: optionalTextFromForm,
    category_id: optionalTextFromForm,
    note: optionalTextFromForm,
    notification_message: optionalTextFromForm,
    frequency: z.enum(RECURRING_FREQUENCIES, "Choose a valid frequency."),
    custom_interval_days: optionalIntegerFromForm,
    start_date: dateFromForm,
    end_date: optionalTextFromForm.refine(
      (value) =>
        value === null ||
        !Number.isNaN(new Date(`${value}T00:00:00`).getTime()),
      "Choose a valid end date.",
    ),
    next_due_date: dateFromForm,
    is_active: checkboxFromForm,
  })
  .superRefine((value, ctx) => {
    if (value.schedule_kind === "standard" && !value.account_id) {
      ctx.addIssue({
        code: "custom",
        input: value.account_id,
        message: "Choose an account.",
        path: ["account_id"],
      });
    }

    if (
      value.schedule_kind === "standard" &&
      value.amount_type === "fixed" &&
      !value.amount
    ) {
      ctx.addIssue({
        code: "custom",
        input: value.amount,
        message: "Enter an amount greater than 0.",
        path: ["amount"],
      });
    }

    if (
      value.schedule_kind === "standard" &&
      value.amount_type === "variable" &&
      value.ledger_action === "auto_post"
    ) {
      ctx.addIssue({
        code: "custom",
        input: value.ledger_action,
        message: "Variable schedules require manual approval.",
        path: ["ledger_action"],
      });
    }

    if (value.frequency === "custom" && !value.custom_interval_days) {
      ctx.addIssue({
        code: "custom",
        input: value.custom_interval_days,
        message: "Enter the number of days between occurrences.",
        path: ["custom_interval_days"],
      });
    }

    if (
      value.end_date &&
      new Date(`${value.end_date}T00:00:00`).getTime() <
        new Date(`${value.start_date}T00:00:00`).getTime()
    ) {
      ctx.addIssue({
        code: "custom",
        input: value.end_date,
        message: "End date must be after the start date.",
        path: ["end_date"],
      });
    }

    if (
      new Date(`${value.next_due_date}T00:00:00`).getTime() <
      new Date(`${value.start_date}T00:00:00`).getTime()
    ) {
      ctx.addIssue({
        code: "custom",
        input: value.next_due_date,
        message: "Next date must be on or after the start date.",
        path: ["next_due_date"],
      });
    }
  })
  .transform((value) => {
    const notificationOnly = value.schedule_kind === "notification_only";

    return {
      scheduleKind: value.schedule_kind,
      name: value.name.trim(),
      type: notificationOnly ? ("expense" as const) : value.type,
      amountType: notificationOnly ? ("variable" as const) : value.amount_type,
      amount:
        notificationOnly || value.amount_type === "variable"
          ? null
          : value.amount,
      ledgerAction: notificationOnly ? ("none" as const) : value.ledger_action,
      accountId: notificationOnly ? null : value.account_id,
      categoryId: notificationOnly ? null : value.category_id,
      note: value.note,
      notificationMessage: value.notification_message,
      frequency: value.frequency,
      customIntervalDays:
        value.frequency === "custom" ? value.custom_interval_days : null,
      startDate: value.start_date,
      endDate: value.end_date,
      nextDueDate: value.next_due_date,
      isActive: value.is_active,
    };
  });

export type RecurringRuleFormValues = z.input<typeof recurringRuleFormSchema>;
export type RecurringRuleInput = z.output<typeof recurringRuleFormSchema>;
