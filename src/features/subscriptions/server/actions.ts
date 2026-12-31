"use server";

import { unstable_rethrow } from "next/navigation";

import { getSupabaseAndUser } from "@/features/auth/server/session";
import { listDueAfterSave } from "@/features/scheduler/server/processor";
import { actionError, actionSuccess } from "@/lib/actions/state";
import { revalidateFinancePaths } from "@/shared/application/revalidation";

import { CreateSubscriptionUseCase } from "../application/use-cases/create-subscription.use-case";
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
    await listDueAfterSave(supabase);
    revalidateFinancePaths();

    return actionSuccess("Subscription saved.");
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not save.",
    );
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
    await listDueAfterSave(supabase);
    revalidateFinancePaths();

    return actionSuccess("Subscription updated.");
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not update.",
    );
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

export async function cancelSubscriptionAction(formData: FormData) {
  const subscriptionId = String(formData.get("id") ?? "");
  const adjustmentType = String(formData.get("adjustmentType") ?? "none");
  const rawAmount = String(formData.get("adjustmentAmount") ?? "")
    .replace(/,/g, "")
    .trim();
  const adjustmentAmount = rawAmount ? Number(rawAmount) : null;
  const accountId = String(formData.get("accountId") ?? "").trim() || null;
  const note = String(formData.get("note") ?? "").trim() || null;

  if (!subscriptionId) {
    return;
  }
  if (
    adjustmentType !== "none" &&
    adjustmentType !== "refund" &&
    adjustmentType !== "fee"
  ) {
    throw new Error("Choose a valid cancellation adjustment.");
  }
  if (
    adjustmentType !== "none" &&
    (!accountId ||
      adjustmentAmount === null ||
      !Number.isFinite(adjustmentAmount) ||
      adjustmentAmount <= 0)
  ) {
    throw new Error(
      "Cancellation refunds and fees need an account and amount.",
    );
  }

  const { supabase } = await getSupabaseAndUser();
  await new SupabaseSubscriptionRepository(supabase).cancel({
    accountId,
    adjustmentAmount,
    adjustmentType,
    note,
    subscriptionId,
  });
  revalidateFinancePaths();
}
