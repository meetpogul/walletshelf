"use server";

import { unstable_rethrow } from "next/navigation";

import { getSupabaseAndUser } from "@/features/auth/server/session";
import { UpdateNotificationSettingsUseCase } from "@/features/insights/application/use-cases/update-notification-settings.use-case";
import { validateNotificationSettingsForm } from "@/features/insights/domain/validation";
import { SupabaseNotificationSettingsRepository } from "@/features/insights/infrastructure/supabase-notification-settings.repository";
import { actionError } from "@/lib/actions/state";
import { revalidateFinancePaths } from "@/shared/application/revalidation";

import type { ActionState } from "@/lib/actions/state";

export async function updateNotificationSettingsAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = validateNotificationSettingsForm(formData);

  if (!parsed.ok) {
    return parsed.state;
  }

  try {
    const { supabase, userId } = await getSupabaseAndUser();

    await new UpdateNotificationSettingsUseCase(
      new SupabaseNotificationSettingsRepository(supabase),
    ).execute(userId, parsed.data);

    revalidateFinancePaths();

    return { ok: true, message: "Notification settings updated." };
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not update settings.",
    );
  }
}
