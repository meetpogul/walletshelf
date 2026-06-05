"use client";

import { emptyActionState } from "@/lib/actions/state";

import { ACTION_REGISTRY } from "./action-registry";
import { getPendingMutations, markFailed, markSynced } from "./queue-manager";
import { pullSync } from "./pull-sync";

type PushSyncResult =
  | { status: "offline" }
  | { failed: number; remaining: number; status: "done"; synced: number };

const MAX_ATTEMPTS = 5;

export async function pushSync(): Promise<PushSyncResult> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { status: "offline" };
  }

  const pending = await getPendingMutations();
  let synced = 0;
  let failed = 0;

  for (const mutation of pending) {
    if (mutation.attempts >= MAX_ATTEMPTS) {
      failed++;
      continue;
    }

    const entry = ACTION_REGISTRY[mutation.action];

    if (!entry) {
      await markFailed(mutation.id, `Unknown action: ${mutation.action}`);
      failed++;
      continue;
    }

    try {
      const formData = new FormData();

      for (const [key, value] of Object.entries(mutation.payload)) {
        formData.append(key, value);
      }

      if (entry.type === "stateful") {
        const result = await entry.fn(emptyActionState, formData);

        if (!result.ok) {
          throw new Error(result.message);
        }
      } else {
        await entry.fn(formData);
      }

      await markSynced(mutation.id);
      synced++;
    } catch (error) {
      await markFailed(
        mutation.id,
        error instanceof Error ? error.message : "Unknown error",
      );
      failed++;
      break;
    }
  }

  if (synced > 0) {
    await pullSync();
  }

  return {
    failed,
    remaining: pending.length - synced,
    status: "done",
    synced,
  };
}
