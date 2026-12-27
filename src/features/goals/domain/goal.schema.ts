import { z } from "zod";

import "@/shared/domain/plain-errors";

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

export const goalFormSchema = z
  .object({
    name: z.string().trim().min(1, "Goal name is required."),
    target_amount: amountFromForm.refine((value) => value > 0, {
      message: "Enter a target greater than 0.",
    }),
    current_amount: amountFromForm.refine((value) => value >= 0, {
      message: "Saved amount cannot be negative.",
    }),
    deadline: optionalDateFromForm,
    icon: optionalTextFromForm,
    color: optionalTextFromForm,
    is_achieved: checkboxFromForm,
  })
  .transform((value) => ({
    name: value.name.trim(),
    targetAmount: value.target_amount,
    currentAmount: value.current_amount,
    deadline: value.deadline,
    icon: value.icon,
    color: value.color,
    isAchieved: value.is_achieved,
  }));

export type GoalFormValues = z.input<typeof goalFormSchema>;
export type GoalInput = z.output<typeof goalFormSchema>;
