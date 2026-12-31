"use server";

import { unstable_rethrow } from "next/navigation";

import { getSupabaseAndUser } from "@/features/auth/server/session";
import { SupabaseCategoryRepository } from "@/features/categories/infrastructure/supabase-category.repository";
import { actionError } from "@/lib/actions/state";
import { revalidateFinancePaths } from "@/shared/application/revalidation";

import {
  hasSameCategory,
  SAME_CATEGORY_MESSAGE,
} from "../domain/same-category";
import { validateCategoryForm } from "../domain/validation";

import type { ActionState } from "@/lib/actions/state";

export async function createCategoryAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = validateCategoryForm(formData);

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase, userId } = await getSupabaseAndUser();
    const categories = new SupabaseCategoryRepository(supabase);
    if (hasSameCategory(await categories.list(), parsed.data)) {
      return actionError(SAME_CATEGORY_MESSAGE);
    }
    await categories.create({ ...parsed.data, userId });

    revalidateFinancePaths();

    return { ok: true, message: "Category saved." };
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not save.",
    );
  }
}

export async function updateCategoryAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = String(formData.get("id") ?? "");
  const parsed = validateCategoryForm(formData);

  if (!id) {
    return actionError("Missing category.");
  }

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase } = await getSupabaseAndUser();
    const categories = new SupabaseCategoryRepository(supabase);
    if (hasSameCategory(await categories.list(), parsed.data, id)) {
      return actionError(SAME_CATEGORY_MESSAGE);
    }
    await categories.update(id, parsed.data);

    revalidateFinancePaths();

    return { ok: true, message: "Category updated." };
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not update.",
    );
  }
}

export async function softDeleteCategoryAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");

  if (!id) {
    return;
  }

  // The signed-in user's client, so row security limits this to their own rows.
  const { supabase } = await getSupabaseAndUser();
  await new SupabaseCategoryRepository(supabase).softDelete(
    id,
    new Date().toISOString(),
  );

  revalidateFinancePaths();
}
