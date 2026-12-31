import { z } from "zod";

import "@/shared/domain/plain-errors";

import { TRANSACTION_TYPES } from "./constants";

/**
 * Coerces a comma-formatted string (e.g. "1,200") to a finite number.
 */
export const amountFromForm = z.preprocess((value) => {
  if (typeof value !== "string") {
    return value;
  }

  // Money has two decimals; the database would round the entry but not the sum.
  return Math.round(Number(value.replace(/,/g, "")) * 100) / 100;
}, z.number().finite());

/**
 * Coerces an empty/whitespace string to null for optional fields.
 */
export const optionalTextFromForm = z.preprocess((value) => {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : null;
}, z.string().nullable());

/**
 * Validates a YYYY-MM-DD date string.
 */
export const dateFromForm = z
  .string()
  .min(1, "Choose a valid date.")
  .refine(
    (value) => !Number.isNaN(new Date(`${value}T00:00:00`).getTime()),
    "Choose a valid date.",
  );

export const transactionFormSchema = z
  .object({
    type: z.enum(TRANSACTION_TYPES, "Choose income, expense or transfer."),
    // Under ₹1 is a slip: a stray dot turns 420 into 0.42.
    amount: amountFromForm.refine((value) => value >= 1, {
      error: (issue) =>
        Number(issue.input) > 0
          ? "Enter at least ₹1."
          : "Enter an amount greater than 0.",
    }),
    account_id: z.string().trim().min(1, "Choose an account."),
    category_id: optionalTextFromForm,
    to_account_id: optionalTextFromForm.optional(),
    savings_goal_id: optionalTextFromForm,
    project_id: optionalTextFromForm,
    date: dateFromForm,
    note: optionalTextFromForm,
    merchant_name: optionalTextFromForm,
  })
  .superRefine((value, ctx) => {
    if (value.type === "expense" && !value.category_id) {
      ctx.addIssue({
        code: "custom",
        message: "Choose a category for expenses.",
        path: ["category_id"],
        input: value.category_id,
      });
    }
    if (value.type === "transfer") {
      const message = !value.to_account_id
        ? "Choose where the money goes."
        : value.to_account_id === value.account_id
          ? "Choose two different accounts."
          : null;
      if (message) {
        ctx.addIssue({
          code: "custom",
          message,
          path: ["to_account_id"],
          input: value.to_account_id,
        });
      }
    }
  })
  .transform((value) => ({
    type: value.type,
    amount: value.amount,
    accountId: value.account_id,
    toAccountId:
      value.type === "transfer" ? (value.to_account_id ?? null) : null,
    categoryId: value.type === "transfer" ? null : value.category_id,
    savingsGoalId: value.type === "income" ? value.savings_goal_id : null,
    projectId: value.type === "expense" ? value.project_id : null,
    date: value.date,
    note: value.note,
    merchantName: value.merchant_name,
  }));

export type TransactionFormValues = z.input<typeof transactionFormSchema>;
export type TransactionInput = z.output<typeof transactionFormSchema>;
