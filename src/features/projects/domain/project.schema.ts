import { z } from "zod";

import "@/shared/domain/plain-errors";

export const amountFromForm = z.preprocess((value) => {
  if (typeof value !== "string") {
    return value;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? Number(trimmed.replace(/,/g, "")) : null;
}, z.number().finite().nullable());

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

export const projectFormSchema = z
  .object({
    name: z.string().trim().min(1, "Project name is required."),
    icon: optionalTextFromForm,
    color: optionalTextFromForm,
    budget: amountFromForm.refine((value) => value === null || value > 0, {
      message: "Budget must be greater than 0.",
    }),
    start_date: optionalDateFromForm,
    end_date: optionalDateFromForm,
    is_active: checkboxFromForm,
    notes: optionalTextFromForm,
  })
  .superRefine((value, ctx) => {
    if (
      value.start_date &&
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
  })
  .transform((value) => ({
    name: value.name.trim(),
    icon: value.icon,
    color: value.color,
    budget: value.budget,
    startDate: value.start_date,
    endDate: value.end_date,
    isActive: value.is_active,
    notes: value.notes,
  }));

export type ProjectFormValues = z.input<typeof projectFormSchema>;
export type ProjectInput = z.output<typeof projectFormSchema>;
