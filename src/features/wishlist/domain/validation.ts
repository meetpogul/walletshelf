import { stringFromFormData } from "@/shared/application/form-data";
import { fieldErrorsFromZod } from "@/shared/application/zod-errors";

import { wishlistFormSchema, type WishlistInput } from "./wishlist.schema";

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

export function validateWishlistForm(
  formData: FormData,
): ValidationResult<WishlistInput> {
  return resultFromSchema(
    wishlistFormSchema.safeParse({
      amount: stringFromFormData(formData, "amount"),
      is_purchased: formData.get("is_purchased") ?? "false",
      name: stringFromFormData(formData, "name"),
      notes: stringFromFormData(formData, "notes"),
      priority: stringFromFormData(formData, "priority") || "medium",
      savings_goal_id: stringFromFormData(formData, "savings_goal_id"),
      target_date: stringFromFormData(formData, "target_date"),
      url: stringFromFormData(formData, "url"),
    }),
  );
}

export type { WishlistInput };
