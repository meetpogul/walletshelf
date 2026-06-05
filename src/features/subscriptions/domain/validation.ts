import { stringFromFormData } from "@/shared/application/form-data";
import { fieldErrorsFromZod } from "@/shared/application/zod-errors";

import {
  subscriptionFormSchema,
  type SubscriptionInput,
} from "./subscription.schema";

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

export function validateSubscriptionForm(
  formData: FormData,
): ValidationResult<SubscriptionInput> {
  return resultFromSchema(
    subscriptionFormSchema.safeParse({
      account_id: stringFromFormData(formData, "account_id"),
      amount: stringFromFormData(formData, "amount"),
      billing_cycle: stringFromFormData(formData, "billing_cycle"),
      category_id: stringFromFormData(formData, "category_id"),
      is_active: formData.get("is_active") ?? "false",
      last_used_date: stringFromFormData(formData, "last_used_date"),
      name: stringFromFormData(formData, "name"),
      next_renewal_date: stringFromFormData(formData, "next_renewal_date"),
      notes: stringFromFormData(formData, "notes"),
      reminder_days: stringFromFormData(formData, "reminder_days") || "3",
      url: stringFromFormData(formData, "url"),
    }),
  );
}

export type { SubscriptionInput };
