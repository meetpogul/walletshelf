"use server";

import { unstable_rethrow } from "next/navigation";

import { getSupabaseAndUser } from "@/features/auth/server/session";
import { SupabaseBudgetRepository } from "@/features/budgets/infrastructure/supabase-budget.repository";
import { actionError } from "@/lib/actions/state";
import { revalidateFinancePaths } from "@/shared/application/revalidation";

import { SAME_BUDGET_MESSAGE } from "../domain/constants";
import { validateBudgetForm } from "../domain/validation";

import type { ActionState } from "@/lib/actions/state";

export async function createBudgetAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = validateBudgetForm(formData);

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase, userId } = await getSupabaseAndUser();
    const budgets = new SupabaseBudgetRepository(supabase);
    if (await budgets.hasSame(parsed.data)) {
      return actionError(SAME_BUDGET_MESSAGE);
    }
    await budgets.create({ ...parsed.data, userId });

    revalidateFinancePaths();

    return { ok: true, message: "Budget saved." };
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not save.",
    );
  }
}

export async function updateBudgetAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = String(formData.get("id") ?? "");
  const parsed = validateBudgetForm(formData);

  if (!id) {
    return actionError("Missing budget.");
  }

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase } = await getSupabaseAndUser();
    const budgets = new SupabaseBudgetRepository(supabase);
    if (await budgets.hasSame(parsed.data, id)) {
      return actionError(SAME_BUDGET_MESSAGE);
    }
    await budgets.update(id, parsed.data);

    revalidateFinancePaths();

    return { ok: true, message: "Budget updated." };
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not update.",
    );
  }
}

export async function softDeleteBudgetAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");

  if (!id) {
    return;
  }

  const { supabase } = await getSupabaseAndUser();
  await new SupabaseBudgetRepository(supabase).softDelete(
    id,
    new Date().toISOString(),
  );

  revalidateFinancePaths();
}

export async function setBudgetActiveAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const isActive = String(formData.get("isActive") ?? "") === "true";

  if (!id) {
    return;
  }

  const { supabase } = await getSupabaseAndUser();
  await new SupabaseBudgetRepository(supabase).setActive(id, isActive);

  revalidateFinancePaths();
}
