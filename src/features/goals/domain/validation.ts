import { stringFromFormData } from "@/shared/application/form-data";
import { fieldErrorsFromZod } from "@/shared/application/zod-errors";

import { goalFormSchema, type GoalInput } from "./goal.schema";

import type { ActionState } from "@/lib/actions/state";
import type { z } from "zod";

type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; state: ActionState };

function resultFromSchema<T>(
  parsed: { success: true; data: T } | { success: false; error: z.ZodError },
): ValidationResult<T> {
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }

  return {
    ok: false,
    state: {
      ok: false,
      message: "Check the highlighted fields.",
      fieldErrors: fieldErrorsFromZod(parsed.error),
    },
  };
}

export function validateGoalForm(
  formData: FormData,
): ValidationResult<GoalInput> {
  return resultFromSchema(
    goalFormSchema.safeParse({
      color: stringFromFormData(formData, "color"),
      current_amount: stringFromFormData(formData, "current_amount") || "0",
      deadline: stringFromFormData(formData, "deadline"),
      icon: stringFromFormData(formData, "icon"),
      is_achieved: formData.get("is_achieved") ?? "false",
      name: stringFromFormData(formData, "name"),
      target_amount: stringFromFormData(formData, "target_amount"),
    }),
  );
}

export type { GoalInput };
