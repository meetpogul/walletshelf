import { stringFromFormData } from "@/shared/application/form-data";
import { fieldErrorsFromZod } from "@/shared/application/zod-errors";

import {
  loanFormSchema,
  loanPaymentFormSchema,
  type LoanInput,
  type LoanPaymentInput,
} from "./loan.schema";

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

export function validateLoanForm(
  formData: FormData,
): ValidationResult<LoanInput> {
  return resultFromSchema(
    loanFormSchema.safeParse({
      account_id: stringFromFormData(formData, "account_id"),
      emi_amount: stringFromFormData(formData, "emi_amount"),
      emi_day: stringFromFormData(formData, "emi_day") || "1",
      emi_reminder_days:
        stringFromFormData(formData, "emi_reminder_days") || "2",
      end_date: stringFromFormData(formData, "end_date"),
      interest_rate: stringFromFormData(formData, "interest_rate"),
      interest_type: stringFromFormData(formData, "interest_type"),
      informal_mode: stringFromFormData(formData, "informal_mode"),
      is_active: formData.get("is_active") ?? "false",
      ledger_action: stringFromFormData(formData, "ledger_action"),
      lender_name: stringFromFormData(formData, "lender_name"),
      loan_kind: stringFromFormData(formData, "loan_kind"),
      loan_type: stringFromFormData(formData, "loan_type"),
      low_balance_threshold: stringFromFormData(
        formData,
        "low_balance_threshold",
      ),
      name: stringFromFormData(formData, "name"),
      next_emi_date: stringFromFormData(formData, "next_emi_date"),
      notes: stringFromFormData(formData, "notes"),
      outstanding_amount: stringFromFormData(formData, "outstanding_amount"),
      penalty_amount: stringFromFormData(formData, "penalty_amount"),
      penalty_type: stringFromFormData(formData, "penalty_type"),
      principal_amount: stringFromFormData(formData, "principal_amount"),
      start_date: stringFromFormData(formData, "start_date"),
      tenure_months: stringFromFormData(formData, "tenure_months"),
    }),
  );
}

export function validateLoanPaymentForm(
  formData: FormData,
): ValidationResult<LoanPaymentInput> {
  return resultFromSchema(
    loanPaymentFormSchema.safeParse({
      account_id: stringFromFormData(formData, "account_id"),
      category_id: stringFromFormData(formData, "category_id"),
      charges_json: stringFromFormData(formData, "charges_json") || "[]",
      extra_amount: stringFromFormData(formData, "extra_amount") || "0",
      interest_amount: stringFromFormData(formData, "interest_amount") || "0",
      note: stringFromFormData(formData, "note"),
      payment_date: stringFromFormData(formData, "payment_date"),
      payment_type: stringFromFormData(formData, "payment_type"),
      prepayment_mode: stringFromFormData(formData, "prepayment_mode"),
      principal_amount: stringFromFormData(formData, "principal_amount") || "0",
      total_amount: stringFromFormData(formData, "total_amount"),
    }),
  );
}

export type { LoanInput, LoanPaymentInput };
