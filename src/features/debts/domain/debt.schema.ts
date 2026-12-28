import { z } from "zod";

import "@/shared/domain/plain-errors";

import {
  DEBT_EVENT_TYPES,
  DEBT_INTEREST_MODES,
  DEBT_REPAYMENT_FREQUENCIES,
  DEBT_TYPES,
} from "./constants";

export const amountFromForm = z.preprocess((value) => {
  if (typeof value !== "string") {
    return value;
  }

  return Number(value.replace(/,/g, ""));
}, z.number().finite());

export const optionalTextFromForm = z.preprocess((value) => {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : null;
}, z.string().nullable());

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

const optionalAmountFromForm = z.preprocess((value) => {
  if (typeof value !== "string") return value ?? null;
  const normalized = value.replace(/,/g, "").trim();
  return normalized ? Number(normalized) : null;
}, z.number().finite().positive().nullable());

const optionalIntegerFromForm = z.preprocess((value) => {
  if (typeof value !== "string") return value ?? null;
  const normalized = value.trim();
  return normalized ? Number(normalized) : null;
}, z.number().int().positive().nullable());

export const debtFormSchema = z
  .object({
    amount: amountFromForm.refine((value) => value > 0, {
      message: "Enter an amount greater than 0.",
    }),
    due_date: optionalDateFromForm,
    account_id: z.string().trim().min(1, "Choose an account."),
    opening_date: z
      .string()
      .min(1, "Choose a date.")
      .refine(
        (value) => !Number.isNaN(new Date(`${value}T00:00:00`).getTime()),
        "Choose a valid date.",
      ),
    has_interest: checkboxFromForm,
    interest_rate: optionalAmountFromForm,
    interest_mode: z.enum(DEBT_INTEREST_MODES).nullable().or(z.literal("")),
    is_settled: checkboxFromForm,
    note: optionalTextFromForm,
    person_name: z.string().trim().min(1, "Person name is required."),
    repayment_amount: optionalAmountFromForm,
    repayment_enabled: checkboxFromForm,
    repayment_frequency: z.enum(DEBT_REPAYMENT_FREQUENCIES),
    repayment_interval_days: optionalIntegerFromForm,
    repayment_start_date: optionalDateFromForm,
    type: z.enum(DEBT_TYPES, "Choose a valid debt type."),
  })
  .superRefine((value, ctx) => {
    if (value.repayment_enabled && !value.repayment_amount) {
      ctx.addIssue({
        code: "custom",
        input: value.repayment_amount,
        message: "Enter a repayment amount.",
        path: ["repayment_amount"],
      });
    }
    if (value.repayment_enabled && !value.repayment_start_date) {
      ctx.addIssue({
        code: "custom",
        input: value.repayment_start_date,
        message: "Choose the first repayment date.",
        path: ["repayment_start_date"],
      });
    }
    if (
      value.repayment_enabled &&
      value.repayment_frequency === "custom" &&
      !value.repayment_interval_days
    ) {
      ctx.addIssue({
        code: "custom",
        input: value.repayment_interval_days,
        message: "Enter the custom interval.",
        path: ["repayment_interval_days"],
      });
    }
    if (value.has_interest && !value.interest_rate) {
      ctx.addIssue({
        code: "custom",
        input: value.interest_rate,
        message: "Enter an interest rate.",
        path: ["interest_rate"],
      });
    }
  })
  .transform((value) => ({
    accountId: value.account_id,
    amount: value.amount,
    dueDate: value.due_date,
    hasInterest: value.has_interest,
    interestMode: value.has_interest ? value.interest_mode || "simple" : null,
    interestRate: value.has_interest ? value.interest_rate : null,
    isSettled: value.is_settled,
    note: value.note,
    openingDate: value.opening_date,
    personName: value.person_name.trim(),
    repaymentAmount: value.repayment_enabled ? value.repayment_amount : null,
    repaymentEnabled: value.repayment_enabled,
    repaymentFrequency: value.repayment_frequency,
    repaymentIntervalDays:
      value.repayment_enabled && value.repayment_frequency === "custom"
        ? value.repayment_interval_days
        : null,
    repaymentStartDate: value.repayment_enabled
      ? value.repayment_start_date
      : null,
    type: value.type,
  }));

export const debtEventFormSchema = z
  .object({
    allow_overpayment: checkboxFromForm,
    debt_id: z.string().trim().min(1, "Missing debt account."),
    event_type: z.enum(DEBT_EVENT_TYPES),
    amount: amountFromForm.refine((value) => value > 0, {
      message: "Enter an amount greater than 0.",
    }),
    event_date: z
      .string()
      .min(1, "Choose a date.")
      .refine(
        (value) => !Number.isNaN(new Date(`${value}T00:00:00`).getTime()),
        "Choose a valid date.",
      ),
    account_id: optionalTextFromForm,
    reduces_side: z
      .enum(["given_side", "received_side", "net"])
      .nullable()
      .or(z.literal("")),
    notes: optionalTextFromForm,
  })
  .superRefine((value, ctx) => {
    const cashEvent = [
      "i_gave",
      "they_gave",
      "i_repaid",
      "they_repaid",
      "top_up",
    ].includes(value.event_type);
    if (cashEvent && !value.account_id) {
      ctx.addIssue({
        code: "custom",
        input: value.account_id,
        message: "Choose an account for this cash event.",
        path: ["account_id"],
      });
    }
  })
  .transform((value) => ({
    accountId: value.account_id,
    allowOverpayment: value.allow_overpayment,
    amount: value.amount,
    debtId: value.debt_id,
    eventDate: value.event_date,
    eventType: value.event_type,
    notes: value.notes,
    reducesSide: value.reduces_side || null,
  }));

export type DebtFormValues = z.input<typeof debtFormSchema>;
export type DebtInput = z.output<typeof debtFormSchema>;
export type DebtEventFormValues = z.input<typeof debtEventFormSchema>;
export type DebtEventInput = z.output<typeof debtEventFormSchema>;
