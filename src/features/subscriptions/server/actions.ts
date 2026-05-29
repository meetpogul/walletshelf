"use server";

import { getSupabaseAndUser } from "@/features/auth/server/session";
import { actionError, actionSuccess } from "@/lib/actions/state";
import { revalidateFinancePaths } from "@/shared/application/revalidation";

import { CreateSubscriptionUseCase } from "../application/use-cases/create-subscription.use-case";
import { DeleteSubscriptionUseCase } from "../application/use-cases/delete-subscription.use-case";
import { RenewSubscriptionUseCase } from "../application/use-cases/renew-subscription.use-case";
import { SetSubscriptionActiveUseCase } from "../application/use-cases/set-subscription-active.use-case";
import { UpdateSubscriptionUseCase } from "../application/use-cases/update-subscription.use-case";
import { SupabaseSubscriptionRepository } from "../infrastructure/supabase-subscription.repository";
import { validateSubscriptionForm } from "../domain/validation";

import type { ActionState } from "@/lib/actions/state";

export async function createSubscriptionAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = validateSubscriptionForm(formData);

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase, userId } = await getSupabaseAndUser();
    await new CreateSubscriptionUseCase(
      new SupabaseSubscriptionRepository(supabase),
    ).execute(parsed.data, userId);
    revalidateFinancePaths();

    return actionSuccess("Subscription saved.");
  } catch (error) {
    return actionError(error instanceof Error ? error.message : "Could not save.");
  }
}

export async function updateSubscriptionAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = String(formData.get("id") ?? "");
  const parsed = validateSubscriptionForm(formData);

  if (!id) {
    return actionError("Missing subscription.");
  }

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase } = await getSupabaseAndUser();
    await new UpdateSubscriptionUseCase(
      new SupabaseSubscriptionRepository(supabase),
    ).execute(id, parsed.data);
    revalidateFinancePaths();

    return actionSuccess("Subscription updated.");
  } catch (error) {
    return actionError(error instanceof Error ? error.message : "Could not update.");
  }
}

export async function setSubscriptionActiveAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const isActive = String(formData.get("isActive") ?? "") === "true";

  if (!id) {
    return;
  }

  const { supabase } = await getSupabaseAndUser();
  await new SetSubscriptionActiveUseCase(
    new SupabaseSubscriptionRepository(supabase),
  ).execute(id, isActive);
  revalidateFinancePaths();
}

export async function renewSubscriptionAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");

  if (!id) {
    return;
  }

  const { supabase } = await getSupabaseAndUser();
  await new RenewSubscriptionUseCase(
    new SupabaseSubscriptionRepository(supabase),
  ).execute(id);
  revalidateFinancePaths();
}

export async function deleteSubscriptionAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");

  if (!id) {
    return;
  }

  const { supabase } = await getSupabaseAndUser();
  await new DeleteSubscriptionUseCase(
    new SupabaseSubscriptionRepository(supabase),
  ).execute(id);
  revalidateFinancePaths();
}
