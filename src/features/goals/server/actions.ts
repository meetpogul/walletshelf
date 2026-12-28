"use server";

import { unstable_rethrow } from "next/navigation";

import { revalidatePath } from "next/cache";

import { getSupabaseAndUser } from "@/features/auth/server/session";
import { CreateGoalUseCase } from "@/features/goals/application/use-cases/create-goal.use-case";
import { DeleteGoalUseCase } from "@/features/goals/application/use-cases/delete-goal.use-case";
import { SetGoalAchievedUseCase } from "@/features/goals/application/use-cases/set-goal-achieved.use-case";
import { UpdateGoalUseCase } from "@/features/goals/application/use-cases/update-goal.use-case";
import { SupabaseGoalRepository } from "@/features/goals/infrastructure/supabase-goal.repository";
import { actionError } from "@/lib/actions/state";
import { revalidateFinancePaths } from "@/shared/application/revalidation";
import { APP_ROUTES } from "@/shared/constants/routes";
import { untouchedFields } from "@/shared/domain/untouched-fields";

import { validateGoalForm } from "../domain/validation";

import type { ActionState } from "@/lib/actions/state";

export async function createGoalAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = validateGoalForm(formData);

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase, userId } = await getSupabaseAndUser();
    await new CreateGoalUseCase(new SupabaseGoalRepository(supabase)).execute(
      parsed.data,
      userId,
    );
    revalidatePlanningPaths();

    return { ok: true, message: "Goal saved." };
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not save.",
    );
  }
}

export async function updateGoalAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = String(formData.get("id") ?? "");
  const parsed = validateGoalForm(formData);

  if (!id) {
    return actionError("Missing goal.");
  }

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase } = await getSupabaseAndUser();
    await new UpdateGoalUseCase(new SupabaseGoalRepository(supabase)).execute(
      id,
      parsed.data,
      untouchedFields(formData, ["current_amount"]),
    );
    revalidatePlanningPaths(id);

    return { ok: true, message: "Goal updated." };
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not update.",
    );
  }
}

export async function deleteGoalAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");

  if (!id) {
    return;
  }

  const { supabase } = await getSupabaseAndUser();
  await new DeleteGoalUseCase(new SupabaseGoalRepository(supabase)).execute(id);
  revalidatePlanningPaths(id);
}

export async function setGoalAchievedAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const isAchieved = String(formData.get("isAchieved") ?? "") === "true";

  if (!id) {
    return;
  }

  const { supabase } = await getSupabaseAndUser();
  await new SetGoalAchievedUseCase(
    new SupabaseGoalRepository(supabase),
  ).execute(id, isAchieved);
  revalidatePlanningPaths(id);
}

function revalidatePlanningPaths(goalId?: string) {
  revalidateFinancePaths();
  revalidatePath(APP_ROUTES.planning);

  if (goalId) {
    revalidatePath(`${APP_ROUTES.planning}/goals/${goalId}`);
  }
}
