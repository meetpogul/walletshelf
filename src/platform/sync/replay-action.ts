"use server";

import { unstable_rethrow } from "next/navigation";
import { z } from "zod";

import { emptyActionState } from "@/lib/actions/state";
import { runAsEditFrom } from "@/platform/supabase/edit-context";
import { friendlyMessage } from "@/shared/application/friendly-message";

import { ACTION_REGISTRY } from "./action-registry";

import type { SkipReason } from "@/features/transactions/domain/change";
import { SERVER_UNREACHABLE_MESSAGE } from "@/shared/application/outage";

export type ReplayResult =
  | { status: "applied" }
  // The server could not be reached: keep the change and try again.
  | { status: "delayed" }
  | { status: "failed"; message: string }
  | { status: "skipped"; reason: SkipReason };

const changeSchema = z.object({
  action: z.string(),
  ageMs: z.number().nonnegative(),
  payload: z.record(z.string(), z.string()),
});

const GENERIC_FAILURE = "That didn't work. Try again in a moment.";

// Saves a change a device kept while offline. It runs here, on the server, so
// that how long ago it was made reaches the database.
export async function replayChange(
  action: string,
  payload: Record<string, string>,
  ageMs: number,
): Promise<ReplayResult> {
  const change = changeSchema.safeParse({ action, ageMs, payload });
  const entry =
    change.success && Object.hasOwn(ACTION_REGISTRY, action)
      ? ACTION_REGISTRY[action]
      : undefined;
  if (!entry) {
    return { status: "failed", message: `Unknown action: ${action}` };
  }

  const formData = new FormData();
  for (const [key, value] of Object.entries(payload)) {
    formData.append(key, value);
  }

  try {
    const outcome = await runAsEditFrom(ageMs, async () => {
      if (entry.type === "plain") {
        await entry.fn(formData);
        return null;
      }

      const state = await entry.fn(emptyActionState, formData);
      return state.ok ? null : state.message;
    });

    if (outcome.skipped) return { status: "skipped", reason: outcome.skipped };

    if (outcome.result === null) return { status: "applied" };

    return outcome.result === SERVER_UNREACHABLE_MESSAGE
      ? { status: "delayed" }
      : { status: "failed", message: outcome.result };
  } catch (error) {
    // Sending an expired sign-in to the login page is not a failure.
    unstable_rethrow(error);
    console.error("Could not apply a queued change:", error);

    // Only reworded messages are shown; the rest may describe the database.
    const raw = error instanceof Error ? error.message : "";
    const friendly = friendlyMessage(raw);
    if (friendly === SERVER_UNREACHABLE_MESSAGE) return { status: "delayed" };

    return {
      status: "failed",
      message: friendly === raw ? GENERIC_FAILURE : friendly,
    };
  }
}
