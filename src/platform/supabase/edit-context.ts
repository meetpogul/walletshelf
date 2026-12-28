import { AsyncLocalStorage } from "node:async_hooks";

import { timedFetch } from "./reachability";

import type { SkipReason } from "@/features/transactions/domain/change";

const EDIT_AGE_HEADER = "x-edit-age-ms";

type Edit = { ageMs: number; skipped?: SkipReason };

const edits = new AsyncLocalStorage<Edit>();

// Saves a change made `ageMs` ago. The database keeps the newer of two edits;
// this reports when the one being saved was the older.
export async function runAsEditFrom<T>(
  ageMs: number,
  run: () => Promise<T>,
): Promise<{ skipped: SkipReason } | { result: T; skipped?: undefined }> {
  const edit: Edit = { ageMs };

  try {
    const result = await edits.run(edit, run);
    return edit.skipped ? { skipped: edit.skipped } : { result };
  } catch (error) {
    // However the feature words the failure, the database's reason counts.
    if (edit.skipped) return { skipped: edit.skipped };
    throw error;
  }
}

// Sends the edit's age with every database request made while saving it.
export const editAwareFetch: typeof fetch = async (input, init) => {
  const edit = edits.getStore();
  if (!edit) return timedFetch(input, init);

  const headers = new Headers(init?.headers);
  headers.set(EDIT_AGE_HEADER, String(edit.ageMs));
  const response = await timedFetch(input, { ...init, headers });

  if (response.status === 409) {
    const body = await response
      .clone()
      .json()
      .catch(() => null);
    if (
      body?.message === "newer_edit" ||
      body?.message === "deleted_elsewhere"
    ) {
      edit.skipped = body.message;
    }
  }

  return response;
};
