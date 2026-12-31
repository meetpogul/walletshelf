"use server";

import { unstable_rethrow } from "next/navigation";

import { getSupabaseAndUser } from "@/features/auth/server/session";
import { listDueAfterSave } from "@/features/scheduler/server/processor";
import { requestIdFrom } from "@/lib/actions/request-id";
import { actionError, actionSuccess } from "@/lib/actions/state";
import { revalidateFinancePaths } from "@/shared/application/revalidation";

import { CreateDebtUseCase } from "../application/use-cases/create-debt.use-case";
import { DeleteDebtUseCase } from "../application/use-cases/delete-debt.use-case";
import { RecordDebtEventUseCase } from "../application/use-cases/record-debt-event.use-case";
import { UpdateDebtUseCase } from "../application/use-cases/update-debt.use-case";
import { SupabaseDebtRepository } from "../infrastructure/supabase-debt.repository";
import { validateDebtEventForm, validateDebtForm } from "../domain/validation";

import type { ActionState } from "@/lib/actions/state";

export async function createDebtAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = validateDebtForm(formData);

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase, userId } = await getSupabaseAndUser();
    await new CreateDebtUseCase(new SupabaseDebtRepository(supabase)).execute(
      parsed.data,
      userId,
      requestIdFrom(formData),
    );
    await listDueAfterSave(supabase);
    revalidateFinancePaths();

    return actionSuccess("Debt saved.");
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not save.",
    );
  }
}

export async function updateDebtAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = String(formData.get("id") ?? "");
  const parsed = validateDebtForm(formData);

  if (!id) {
    return actionError("Missing debt.");
  }

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase } = await getSupabaseAndUser();
    await new UpdateDebtUseCase(new SupabaseDebtRepository(supabase)).execute(
      id,
      parsed.data,
    );
    await listDueAfterSave(supabase);
    revalidateFinancePaths();

    return actionSuccess("Debt updated.");
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not update.",
    );
  }
}

export async function recordDebtEventAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = validateDebtEventForm(formData);

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase } = await getSupabaseAndUser();
    await new RecordDebtEventUseCase(
      new SupabaseDebtRepository(supabase),
    ).execute(parsed.data, requestIdFrom(formData));
    revalidateFinancePaths();

    return actionSuccess("Debt event recorded.");
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not record event.",
    );
  }
}

export async function archiveDebtAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");

  if (!id) {
    return;
  }

  const { supabase } = await getSupabaseAndUser();
  await new DeleteDebtUseCase(new SupabaseDebtRepository(supabase)).execute(id);
  revalidateFinancePaths();
}
