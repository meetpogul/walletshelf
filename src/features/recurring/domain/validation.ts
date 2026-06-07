import { emptyActionState } from "@/lib/actions/state";
import { stringFromFormData } from "@/shared/application/form-data";
import { fieldErrorsFromZod } from "@/shared/application/zod-errors";
import { validErr, validOk } from "@/shared/domain/result";

import {
  recurringRuleFormSchema,
  type RecurringRuleInput,
} from "./recurring.schema";

import type { ValidationResult } from "@/shared/domain/result";
import type { z } from "zod";

function resultFromSchema<T>(
  parsed: { success: true; data: T } | { success: false; error: z.ZodError },
): ValidationResult<T> {
  if (parsed.success) {
    return validOk(parsed.data);
  }

  return validErr({
    ok: false,
    message: "Check the highlighted fields.",
    fieldErrors: fieldErrorsFromZod(parsed.error),
  });
}

export function validateRecurringRuleForm(
  formData: FormData,
): ValidationResult<RecurringRuleInput> {
  return resultFromSchema(
    recurringRuleFormSchema.safeParse({
      account_id: stringFromFormData(formData, "account_id"),
      amount: stringFromFormData(formData, "amount"),
      amount_type: stringFromFormData(formData, "amount_type"),
      category_id: stringFromFormData(formData, "category_id"),
      custom_interval_days: stringFromFormData(
        formData,
        "custom_interval_days",
      ),
      end_date: stringFromFormData(formData, "end_date"),
      frequency: stringFromFormData(formData, "frequency"),
      is_active: formData.get("is_active") ?? "false",
      ledger_action: stringFromFormData(formData, "ledger_action"),
      name: stringFromFormData(formData, "name"),
      next_due_date: stringFromFormData(formData, "next_due_date"),
      note: stringFromFormData(formData, "note"),
      notification_message: stringFromFormData(
        formData,
        "notification_message",
      ),
      schedule_kind: stringFromFormData(formData, "schedule_kind"),
      start_date: stringFromFormData(formData, "start_date"),
      type: stringFromFormData(formData, "type"),
    }),
  );
}

export { emptyActionState };
export type { RecurringRuleInput };
