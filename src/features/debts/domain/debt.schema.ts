import { z } from "zod";

import { DEBT_TYPES } from "./constants";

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
  (value) => value === null || !Number.isNaN(new Date(`${value}T00:00:00`).getTime()),
  "Choose a valid date.",
);

export const checkboxFromForm = z.preprocess((value) => {
  if (typeof value === "boolean") {
    return value;
  }

  return value === "on" || value === "true";
}, z.boolean());

export const debtFormSchema = z
  .object({
    amount: amountFromForm.refine((value) => value > 0, {
      message: "Enter an amount greater than 0.",
    }),
    due_date: optionalDateFromForm,
    is_settled: checkboxFromForm,
    note: optionalTextFromForm,
    person_name: z.string().trim().min(1, "Person name is required."),
    type: z.enum(DEBT_TYPES, "Choose a valid debt type."),
  })
  .transform((value) => ({
    amount: value.amount,
    dueDate: value.due_date,
    isSettled: value.is_settled,
    note: value.note,
    personName: value.person_name.trim(),
    type: value.type,
  }));

export type DebtFormValues = z.input<typeof debtFormSchema>;
export type DebtInput = z.output<typeof debtFormSchema>;
