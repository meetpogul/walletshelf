"use server";

import { unstable_rethrow } from "next/navigation";

import { getSupabaseAndUser } from "@/features/auth/server/session";
import {
  actionError,
  actionSuccess,
  emptyActionState,
} from "@/lib/actions/state";
import { stringFromFormData } from "@/shared/application/form-data";
import { revalidateFinancePaths } from "@/shared/application/revalidation";
import { fieldErrorsFromZod } from "@/shared/application/zod-errors";

import { ConfirmScheduledEventUseCase } from "../application/use-cases/confirm-scheduled-event.use-case";
import { RegisterDeviceTokenUseCase } from "../application/use-cases/register-device-token.use-case";
import { RescheduleScheduledEventUseCase } from "../application/use-cases/reschedule-scheduled-event.use-case";
import { SkipScheduledEventUseCase } from "../application/use-cases/skip-scheduled-event.use-case";
import {
  confirmScheduledEventSchema,
  registerDeviceTokenSchema,
  rescheduleScheduledEventSchema,
  skipScheduledEventSchema,
} from "../domain/scheduler.schema";
import { SupabaseSchedulerRepository } from "../infrastructure/supabase-scheduler.repository";
import {
  autoPostDueScheduledEvents,
  generateDueScheduledEvents,
  todayKey,
} from "./processor";

import type { ActionState } from "@/lib/actions/state";
import type { z } from "zod";

export async function confirmScheduledEventAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = confirmScheduledEventSchema.safeParse({
    actualAmount: stringFromFormData(formData, "actualAmount"),
    applyPenalty: formData.get("applyPenalty") ?? "false",
    id: stringFromFormData(formData, "id"),
    note: stringFromFormData(formData, "note"),
    postedDate: stringFromFormData(formData, "postedDate") || todayKey(),
  });

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  try {
    const { supabase } = await getSupabaseAndUser();
    const result = await new ConfirmScheduledEventUseCase(
      new SupabaseSchedulerRepository(supabase),
    ).execute(parsed.data);

    revalidateFinancePaths();

    if (result.status === "already_actioned") {
      return actionSuccess("Scheduled event was already processed.");
    }

    return actionSuccess(
      result.status === "confirmed_without_ledger"
        ? "Scheduled event confirmed."
        : "Scheduled event posted.",
    );
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not confirm event.",
    );
  }
}

export async function skipScheduledEventAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = skipScheduledEventSchema.safeParse({
    id: stringFromFormData(formData, "id"),
    note: stringFromFormData(formData, "note"),
  });

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  try {
    const { supabase } = await getSupabaseAndUser();
    const result = await new SkipScheduledEventUseCase(
      new SupabaseSchedulerRepository(supabase),
    ).execute(parsed.data);

    revalidateFinancePaths();

    return actionSuccess(
      result.status === "already_actioned"
        ? "Scheduled event was already processed."
        : "Scheduled event skipped.",
    );
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not skip event.",
    );
  }
}

export async function rescheduleScheduledEventAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = rescheduleScheduledEventSchema.safeParse({
    id: stringFromFormData(formData, "id"),
    newDueDate: stringFromFormData(formData, "newDueDate"),
    note: stringFromFormData(formData, "note"),
  });

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  try {
    const { supabase } = await getSupabaseAndUser();
    const result = await new RescheduleScheduledEventUseCase(
      new SupabaseSchedulerRepository(supabase),
    ).execute(parsed.data);

    revalidateFinancePaths();

    return actionSuccess(
      result.status === "already_actioned"
        ? "Scheduled event was already processed."
        : "Scheduled event rescheduled.",
    );
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not reschedule event.",
    );
  }
}

export async function registerDeviceTokenAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = registerDeviceTokenSchema.safeParse({
    deviceName: stringFromFormData(formData, "deviceName"),
    deviceType: stringFromFormData(formData, "deviceType"),
    fcmToken: stringFromFormData(formData, "fcmToken"),
  });

  if (!parsed.success) {
    return validationError(parsed.error);
  }

  try {
    const { supabase, userId } = await getSupabaseAndUser();

    await new RegisterDeviceTokenUseCase(
      new SupabaseSchedulerRepository(supabase),
    ).execute(parsed.data, userId);

    return actionSuccess("Device registered for notifications.");
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error ? error.message : "Could not register device.",
    );
  }
}

export async function markNotificationReadAction(formData: FormData) {
  // One line can stand for many reminders, sent as a comma separated list.
  const ids = stringFromFormData(formData, "id").split(",").filter(Boolean);

  if (ids.length === 0) {
    return;
  }

  const { supabase } = await getSupabaseAndUser();
  await new SupabaseSchedulerRepository(supabase).markNotificationsRead(
    ids,
    new Date().toISOString(),
  );
  revalidateFinancePaths();
}

export async function markAllNotificationsReadAction() {
  const { supabase, userId } = await getSupabaseAndUser();
  await new SupabaseSchedulerRepository(supabase).markAllNotificationsRead(
    userId,
    new Date().toISOString(),
  );
  revalidateFinancePaths();
}

export async function deactivateDeviceTokenAction(formData: FormData) {
  const id = stringFromFormData(formData, "id");
  if (!id) return;

  const { supabase } = await getSupabaseAndUser();
  await new SupabaseSchedulerRepository(supabase).deactivateDeviceToken(id);
  revalidateFinancePaths();
}

export async function retryNotificationAction(formData: FormData) {
  const id = stringFromFormData(formData, "id");
  if (!id) return;

  const { supabase } = await getSupabaseAndUser();
  await new SupabaseSchedulerRepository(supabase).retryNotification(id);
  revalidateFinancePaths();
}

export async function generateDueScheduledEventsAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const { supabase } = await getSupabaseAndUser();
    const result = await generateDueScheduledEvents(
      supabase,
      stringFromFormData(formData, "dueOn") || todayKey(),
    );

    revalidateFinancePaths();

    return actionSuccess(
      `Generated ${result.created} scheduled event${result.created === 1 ? "" : "s"}.`,
    );
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error
        ? error.message
        : "Could not generate scheduled events.",
    );
  }
}

export async function autoPostDueScheduledEventsAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    const { supabase } = await getSupabaseAndUser();
    const result = await autoPostDueScheduledEvents(
      supabase,
      stringFromFormData(formData, "dueOn") || todayKey(),
    );

    revalidateFinancePaths();

    if (result.failures.length > 0) {
      return actionError(
        `Posted ${result.posted} event${result.posted === 1 ? "" : "s"} with ${result.failures.length} failure${result.failures.length === 1 ? "" : "s"}.`,
      );
    }

    return actionSuccess(
      `Posted ${result.posted} scheduled event${result.posted === 1 ? "" : "s"}.`,
    );
  } catch (error) {
    unstable_rethrow(error);
    return actionError(
      error instanceof Error
        ? error.message
        : "Could not auto-post scheduled events.",
    );
  }
}

export async function confirmScheduledEventPlainAction(formData: FormData) {
  await assertActionSuccess(
    await confirmScheduledEventAction(emptyActionState, formData),
  );
}

export async function skipScheduledEventPlainAction(formData: FormData) {
  await assertActionSuccess(
    await skipScheduledEventAction(emptyActionState, formData),
  );
}

export async function rescheduleScheduledEventPlainAction(formData: FormData) {
  await assertActionSuccess(
    await rescheduleScheduledEventAction(emptyActionState, formData),
  );
}

function validationError(error: z.ZodError): ActionState {
  return {
    fieldErrors: fieldErrorsFromZod(error),
    message: "Check the highlighted fields.",
    ok: false,
  };
}

async function assertActionSuccess(state: ActionState) {
  if (!state.ok) {
    throw new Error(state.message || "Scheduled event action failed.");
  }
}
