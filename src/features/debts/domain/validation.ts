import { stringFromFormData } from "@/shared/application/form-data";
import { fieldErrorsFromZod } from "@/shared/application/zod-errors";

import { debtFormSchema, type DebtInput } from "./debt.schema";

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

export function validateDebtForm(formData: FormData): ValidationResult<DebtInput> {
  return resultFromSchema(
    debtFormSchema.safeParse({
      amount: stringFromFormData(formData, "amount"),
      due_date: stringFromFormData(formData, "due_date"),
      is_settled: formData.get("is_settled") ?? "false",
      note: stringFromFormData(formData, "note"),
      person_name: stringFromFormData(formData, "person_name"),
      type: stringFromFormData(formData, "type"),
    }),
  );
}

export type { DebtInput };
