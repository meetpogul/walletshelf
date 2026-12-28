"use server";

import { unstable_rethrow } from "next/navigation";

import { indiaDateKey } from "@/shared/domain/india-date";
import { revalidatePath } from "next/cache";

import { getSupabaseAndUser } from "@/features/auth/server/session";
import { CreateWishlistItemUseCase } from "@/features/wishlist/application/use-cases/create-wishlist-item.use-case";
import { DeleteWishlistItemUseCase } from "@/features/wishlist/application/use-cases/delete-wishlist-item.use-case";
import { SetWishlistPurchasedUseCase } from "@/features/wishlist/application/use-cases/set-wishlist-purchased.use-case";
import { UpdateWishlistItemUseCase } from "@/features/wishlist/application/use-cases/update-wishlist-item.use-case";
import { SupabaseWishlistRepository } from "@/features/wishlist/infrastructure/supabase-wishlist.repository";
import { actionError } from "@/lib/actions/state";
import { revalidateFinancePaths } from "@/shared/application/revalidation";
import { APP_ROUTES } from "@/shared/constants/routes";

import { validateWishlistForm } from "../domain/validation";

import type { ActionState } from "@/lib/actions/state";

export async function createWishlistItemAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = validateWishlistForm(formData);

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase, userId } = await getSupabaseAndUser();
    await new CreateWishlistItemUseCase(
      new SupabaseWishlistRepository(supabase),
    ).execute(parsed.data, userId);
    revalidatePlanningPaths(parsed.data.savingsGoalId);

    return { ok: true, message: "Wishlist item saved." };
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not save.",
    );
  }
}

export async function updateWishlistItemAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = String(formData.get("id") ?? "");
  const parsed = validateWishlistForm(formData);

  if (!id) {
    return actionError("Missing wishlist item.");
  }

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase } = await getSupabaseAndUser();
    await new UpdateWishlistItemUseCase(
      new SupabaseWishlistRepository(supabase),
    ).execute(id, parsed.data);
    revalidatePlanningPaths(parsed.data.savingsGoalId);

    return { ok: true, message: "Wishlist item updated." };
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not update.",
    );
  }
}

export async function deleteWishlistItemAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const goalId = String(formData.get("goalId") ?? "");

  if (!id) {
    return;
  }

  const { supabase } = await getSupabaseAndUser();
  await new DeleteWishlistItemUseCase(
    new SupabaseWishlistRepository(supabase),
  ).execute(id);
  revalidatePlanningPaths(goalId || null);
}

export async function setWishlistPurchasedAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const goalId = String(formData.get("goalId") ?? "");
  const isPurchased = String(formData.get("isPurchased") ?? "") === "true";

  if (!id) {
    return;
  }

  const { supabase } = await getSupabaseAndUser();
  await new SetWishlistPurchasedUseCase(
    new SupabaseWishlistRepository(supabase),
  ).execute(id, isPurchased, indiaDateKey());
  revalidatePlanningPaths(goalId || null);
}

function revalidatePlanningPaths(goalId?: string | null) {
  revalidateFinancePaths();
  revalidatePath(APP_ROUTES.planning);

  if (goalId) {
    revalidatePath(`${APP_ROUTES.planning}/goals/${goalId}`);
  }
}
