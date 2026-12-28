import { z } from "zod";

import "@/shared/domain/plain-errors";

import {
  INTEREST_TYPES,
  INFORMAL_LOAN_MODES,
  LOAN_KINDS,
  LOAN_LEDGER_ACTIONS,
  LOAN_PAYMENT_TYPES,
  LOAN_PENALTY_TYPES,
  LOAN_TYPES,
} from "./constants";

export const amountFromForm = z.preprocess((value) => {
  if (typeof value !== "string") {
    return value;
  }

  return Number(value.replace(/,/g, ""));
}, z.number().finite());

export const optionalAmountFromForm = z.preprocess((value) => {
  if (typeof value !== "string") {
    return value ?? null;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? Number(trimmed.replace(/,/g, "")) : null;
}, z.number().finite().nullable());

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

const paymentChargesFromForm = z
  .string()
  .default("[]")
  .transform((value, ctx) => {
    try {
      return JSON.parse(value) as unknown;
    } catch {
      ctx.addIssue({
        code: "custom",
        message: "Payment charges are invalid.",
      });
      return z.NEVER;
    }
  })
  .pipe(
    z
      .array(
        z.object({
          amount: z.number().finite().positive(),
          label: z.string().trim().min(1).max(80),
        }),
      )
      .max(10),
  );

export const loanFormSchema = z
  .object({
    account_id: optionalTextFromForm,
    emi_amount: amountFromForm.refine((value) => value > 0, {
      message: "Enter an EMI greater than 0.",
    }),
    emi_day: integerFromForm.refine(
      (value) => value >= 1 && value <= 31,
      "EMI day must be between 1 and 31.",
    ),
    emi_reminder_days: integerFromForm.refine(
      (value) => value >= 0,
      "Reminder days cannot be negative.",
    ),
    end_date: dateFromForm,
    interest_rate: amountFromForm.refine((value) => value >= 0, {
      message: "Interest rate cannot be negative.",
    }),
    interest_type: z
      .string()
      .refine(
        (value): value is (typeof INTEREST_TYPES)[number] =>
          INTEREST_TYPES.includes(value as (typeof INTEREST_TYPES)[number]),
        "Choose a valid interest type.",
      ),
    is_active: checkboxFromForm,
    informal_mode: z.enum(INFORMAL_LOAN_MODES).nullable().or(z.literal("")),
    ledger_action: z.enum(LOAN_LEDGER_ACTIONS),
    lender_name: optionalTextFromForm,
    loan_kind: z.enum(LOAN_KINDS),
    loan_type: z
      .string()
      .refine(
        (value): value is (typeof LOAN_TYPES)[number] =>
          LOAN_TYPES.includes(value as (typeof LOAN_TYPES)[number]),
        "Choose a valid loan type.",
      ),
    low_balance_threshold: optionalAmountFromForm.refine(
      (value) => value === null || value > 0,
      "Threshold must be greater than 0.",
    ),
    name: z.string().trim().min(1, "Loan name is required."),
    notes: optionalTextFromForm,
    outstanding_amount: optionalAmountFromForm.refine(
      (value) => value === null || value >= 0,
      "Outstanding amount cannot be negative.",
    ),
    next_emi_date: dateFromForm,
    principal_amount: amountFromForm.refine((value) => value > 0, {
      message: "Enter a principal amount greater than 0.",
    }),
    penalty_amount: optionalAmountFromForm.refine(
      (value) => value === null || value >= 0,
      "Penalty cannot be negative.",
    ),
    penalty_type: z.enum(LOAN_PENALTY_TYPES).nullable().or(z.literal("")),
    start_date: dateFromForm,
    tenure_months: integerFromForm.refine(
      (value) => value > 0,
      "Tenure must be greater than 0.",
    ),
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

    if (value.loan_kind === "informal" && !value.informal_mode) {
      ctx.addIssue({
        code: "custom",
        input: value.informal_mode,
        message: "Choose an informal loan mode.",
        path: ["informal_mode"],
      });
    }

    if (
      value.loan_kind === "informal" &&
      value.informal_mode === "no_interest" &&
      value.interest_rate !== 0
    ) {
      ctx.addIssue({
        code: "custom",
        input: value.interest_rate,
        message: "No-interest loans must use a 0% rate.",
        path: ["interest_rate"],
      });
    }

    if (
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
  })
  .transform((value) => ({
    accountId: value.account_id,
    emiAmount: value.emi_amount,
    emiDay: value.emi_day,
    emiReminderDays: value.emi_reminder_days,
    endDate: value.end_date,
    interestRate: value.interest_rate,
    interestType: value.interest_type,
    informalMode:
      value.loan_kind === "informal" && value.informal_mode
        ? value.informal_mode
        : null,
    isActive: value.is_active,
    ledgerAction: value.ledger_action,
    lenderName: value.lender_name,
    loanKind: value.loan_kind,
    loanType: value.loan_type,
    lowBalanceThreshold: value.low_balance_threshold,
    name: value.name.trim(),
    notes: value.notes,
    outstandingAmount: value.outstanding_amount,
    nextEmiDate: value.next_emi_date,
    principalAmount: value.principal_amount,
    penaltyAmount: value.penalty_amount,
    penaltyType: value.penalty_type || null,
    startDate: value.start_date,
    tenureMonths: value.tenure_months,
  }));

export const loanPaymentFormSchema = z
  .object({
    account_id: z.string().trim().min(1, "Choose an account."),
    category_id: optionalTextFromForm,
    charges_json: paymentChargesFromForm,
    extra_amount: amountFromForm.refine((value) => value >= 0, {
      message: "Extra amount cannot be negative.",
    }),
    interest_amount: amountFromForm.refine((value) => value >= 0, {
      message: "Interest amount cannot be negative.",
    }),
    note: optionalTextFromForm,
    payment_date: dateFromForm,
    payment_type: z
      .string()
      .refine(
        (value): value is (typeof LOAN_PAYMENT_TYPES)[number] =>
          LOAN_PAYMENT_TYPES.includes(
            value as (typeof LOAN_PAYMENT_TYPES)[number],
          ),
        "Choose a valid payment type.",
      ),
    prepayment_mode: z
      .enum(["reduce_emi", "reduce_tenure"])
      .nullable()
      .or(z.literal("")),
    principal_amount: amountFromForm.refine((value) => value >= 0, {
      message: "Principal amount cannot be negative.",
    }),
    total_amount: amountFromForm.refine((value) => value > 0, {
      message: "Enter a payment greater than 0.",
    }),
  })
  .superRefine((value, ctx) => {
    const chargeTotal = value.charges_json.reduce(
      (total, charge) => total + charge.amount,
      0,
    );
    const parts =
      value.principal_amount +
      value.interest_amount +
      value.extra_amount +
      chargeTotal;

    if (Math.abs(parts - value.total_amount) > 0.01) {
      ctx.addIssue({
        code: "custom",
        input: value.total_amount,
        message: "Payment total must equal principal, interest, and extra.",
        path: ["total_amount"],
      });
    }

    if (
      value.payment_type === "interest_only" &&
      (value.principal_amount > 0 || value.extra_amount > 0)
    ) {
      ctx.addIssue({
        code: "custom",
        input: value.payment_type,
        message: "Interest-only payments cannot reduce principal.",
        path: ["payment_type"],
      });
    }

    if (
      (value.payment_type === "extra" ||
        value.payment_type === "foreclosure") &&
      !value.prepayment_mode
    ) {
      ctx.addIssue({
        code: "custom",
        input: value.prepayment_mode,
        message: "Choose how this payment changes the loan.",
        path: ["prepayment_mode"],
      });
    }
  })
  .transform((value) => ({
    accountId: value.account_id,
    categoryId: value.category_id,
    charges: value.charges_json,
    extraAmount: value.extra_amount,
    interestAmount: value.interest_amount,
    note: value.note,
    paymentDate: value.payment_date,
    paymentType: value.payment_type,
    prepaymentMode: value.prepayment_mode || null,
    principalAmount: value.principal_amount,
    totalAmount: value.total_amount,
  }));

export type LoanFormValues = z.input<typeof loanFormSchema>;
export type LoanInput = z.output<typeof loanFormSchema>;
export type LoanPaymentFormValues = z.input<typeof loanPaymentFormSchema>;
export type LoanPaymentInput = z.output<typeof loanPaymentFormSchema>;
