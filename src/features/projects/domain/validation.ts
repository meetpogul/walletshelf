import { stringFromFormData } from "@/shared/application/form-data";
import { fieldErrorsFromZod } from "@/shared/application/zod-errors";

import { projectFormSchema, type ProjectInput } from "./project.schema";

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

export function validateProjectForm(
  formData: FormData,
): ValidationResult<ProjectInput> {
  return resultFromSchema(
    projectFormSchema.safeParse({
      budget: stringFromFormData(formData, "budget"),
      color: stringFromFormData(formData, "color"),
      end_date: stringFromFormData(formData, "end_date"),
      icon: stringFromFormData(formData, "icon"),
      is_active: formData.get("is_active") ?? "false",
      name: stringFromFormData(formData, "name"),
      notes: stringFromFormData(formData, "notes"),
      start_date: stringFromFormData(formData, "start_date"),
    }),
  );
}

export type { ProjectInput };
