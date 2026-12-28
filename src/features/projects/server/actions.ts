"use server";

import { unstable_rethrow } from "next/navigation";

import { revalidatePath } from "next/cache";

import { getSupabaseAndUser } from "@/features/auth/server/session";
import { CreateProjectUseCase } from "@/features/projects/application/use-cases/create-project.use-case";
import { DeleteProjectUseCase } from "@/features/projects/application/use-cases/delete-project.use-case";
import { SetProjectActiveUseCase } from "@/features/projects/application/use-cases/set-project-active.use-case";
import { UpdateProjectUseCase } from "@/features/projects/application/use-cases/update-project.use-case";
import { SupabaseProjectRepository } from "@/features/projects/infrastructure/supabase-project.repository";
import { actionError } from "@/lib/actions/state";
import { revalidateFinancePaths } from "@/shared/application/revalidation";
import { APP_ROUTES } from "@/shared/constants/routes";

import { validateProjectForm } from "../domain/validation";

import type { ActionState } from "@/lib/actions/state";

export async function createProjectAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = validateProjectForm(formData);

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase, userId } = await getSupabaseAndUser();
    await new CreateProjectUseCase(
      new SupabaseProjectRepository(supabase),
    ).execute(parsed.data, userId);
    revalidatePlanningPaths();

    return { ok: true, message: "Project saved." };
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not save.",
    );
  }
}

export async function updateProjectAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = String(formData.get("id") ?? "");
  const parsed = validateProjectForm(formData);

  if (!id) {
    return actionError("Missing project.");
  }

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase } = await getSupabaseAndUser();
    await new UpdateProjectUseCase(
      new SupabaseProjectRepository(supabase),
    ).execute(id, parsed.data);
    revalidatePlanningPaths(id);

    return { ok: true, message: "Project updated." };
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not update.",
    );
  }
}

export async function deleteProjectAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");

  if (!id) {
    return;
  }

  const { supabase } = await getSupabaseAndUser();
  await new DeleteProjectUseCase(
    new SupabaseProjectRepository(supabase),
  ).execute(id);
  revalidatePlanningPaths(id);
}

export async function setProjectActiveAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const isActive = String(formData.get("isActive") ?? "") === "true";

  if (!id) {
    return;
  }

  const { supabase } = await getSupabaseAndUser();
  await new SetProjectActiveUseCase(
    new SupabaseProjectRepository(supabase),
  ).execute(id, isActive);
  revalidatePlanningPaths(id);
}

function revalidatePlanningPaths(projectId?: string) {
  revalidateFinancePaths();
  revalidatePath(APP_ROUTES.planning);

  if (projectId) {
    revalidatePath(`${APP_ROUTES.planning}/projects/${projectId}`);
  }
}
