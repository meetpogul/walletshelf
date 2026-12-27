import { z } from "zod";

import "@/shared/domain/plain-errors";

import { WISHLIST_PRIORITIES } from "./constants";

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

export const optionalUrlFromForm = optionalTextFromForm.refine(
  (value) => value === null || z.string().url().safeParse(value).success,
  "Enter a valid URL.",
);

export const checkboxFromForm = z.preprocess((value) => {
  if (typeof value === "boolean") {
    return value;
  }

  return value === "on" || value === "true";
}, z.boolean());

export const wishlistFormSchema = z
  .object({
    savings_goal_id: optionalTextFromForm,
    name: z.string().trim().min(1, "Item name is required."),
    amount: amountFromForm.refine((value) => value > 0, {
      message: "Enter an amount greater than 0.",
    }),
    priority: z.enum(WISHLIST_PRIORITIES, "Choose a valid priority."),
    target_date: optionalDateFromForm,
    url: optionalUrlFromForm,
    notes: optionalTextFromForm,
    is_purchased: checkboxFromForm,
  })
  .transform((value) => ({
    savingsGoalId: value.savings_goal_id,
    name: value.name.trim(),
    amount: value.amount,
    priority: value.priority,
    targetDate: value.target_date,
    url: value.url,
    notes: value.notes,
    isPurchased: value.is_purchased,
  }));

export type WishlistFormValues = z.input<typeof wishlistFormSchema>;
export type WishlistInput = z.output<typeof wishlistFormSchema>;
