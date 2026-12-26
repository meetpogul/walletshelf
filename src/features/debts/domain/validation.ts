import { stringFromFormData } from "@/shared/application/form-data";
import { fieldErrorsFromZod } from "@/shared/application/zod-errors";

import {
  debtEventFormSchema,
  debtFormSchema,
  type DebtEventInput,
  type DebtInput,
} from "./debt.schema";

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

export function validateDebtForm(
  formData: FormData,
): ValidationResult<DebtInput> {
  return resultFromSchema(
    debtFormSchema.safeParse({
      account_id: stringFromFormData(formData, "account_id"),
      amount: stringFromFormData(formData, "amount"),
      due_date: stringFromFormData(formData, "due_date"),
      has_interest: formData.get("has_interest") ?? "false",
      interest_mode: stringFromFormData(formData, "interest_mode"),
      interest_rate: stringFromFormData(formData, "interest_rate"),
      is_settled: formData.get("is_settled") ?? "false",
      note: stringFromFormData(formData, "note"),
      opening_date: stringFromFormData(formData, "opening_date"),
      person_name: stringFromFormData(formData, "person_name"),
      repayment_amount: stringFromFormData(formData, "repayment_amount"),
      repayment_enabled: formData.get("repayment_enabled") ?? "false",
      repayment_frequency:
        stringFromFormData(formData, "repayment_frequency") || "monthly",
      repayment_interval_days: stringFromFormData(
        formData,
        "repayment_interval_days",
      ),
      repayment_start_date: stringFromFormData(
        formData,
        "repayment_start_date",
      ),
      type: stringFromFormData(formData, "type"),
    }),
  );
}

export function validateDebtEventForm(
  formData: FormData,
): ValidationResult<DebtEventInput> {
  return resultFromSchema(
    debtEventFormSchema.safeParse({
      account_id: stringFromFormData(formData, "account_id"),
      allow_overpayment: formData.get("allow_overpayment") ?? "false",
      amount: stringFromFormData(formData, "amount"),
      debt_id: stringFromFormData(formData, "debt_id"),
      event_date: stringFromFormData(formData, "event_date"),
      event_type: stringFromFormData(formData, "event_type"),
      notes: stringFromFormData(formData, "notes"),
      reduces_side: stringFromFormData(formData, "reduces_side"),
    }),
  );
}

export type { DebtEventInput, DebtInput };
