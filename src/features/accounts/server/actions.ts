"use server";

import { unstable_rethrow } from "next/navigation";

import { SupabaseAccountRepository } from "@/features/accounts/infrastructure/supabase-account.repository";
import { getSupabaseAndUser } from "@/features/auth/server/session";
import { actionError } from "@/lib/actions/state";
import { revalidateFinancePaths } from "@/shared/application/revalidation";
import { untouchedFields } from "@/shared/domain/untouched-fields";

import { validateAccountForm } from "../domain/validation";

import type { ActionState } from "@/lib/actions/state";

export async function createAccountAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = validateAccountForm(formData);

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase, userId } = await getSupabaseAndUser();
    await new SupabaseAccountRepository(supabase).create({
      ...parsed.data,
      userId,
    });

    revalidateFinancePaths();

    return { ok: true, message: "Account saved." };
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not save.",
    );
  }
}

export async function updateAccountAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = String(formData.get("id") ?? "");
  const parsed = validateAccountForm(formData);

  if (!id) {
    return actionError("Missing account.");
  }

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase } = await getSupabaseAndUser();
    await new SupabaseAccountRepository(supabase).update(
      id,
      parsed.data,
      // A change between card and other account turns the sign of the figure.
      formData.get("type") === formData.get("loaded_type")
        ? untouchedFields(formData, ["balance"])
        : [],
    );

    revalidateFinancePaths();

    return { ok: true, message: "Account updated." };
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not update.",
    );
  }
}

export async function softDeleteAccountAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");

  if (!id) {
    return;
  }

  // The signed-in user's client, so row security limits this to their own rows.
  const { supabase } = await getSupabaseAndUser();
  await new SupabaseAccountRepository(supabase).softDelete(
    id,
    new Date().toISOString(),
  );

  revalidateFinancePaths();
}
