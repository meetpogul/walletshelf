"use client";

import {
  deleteOne,
  getSyncMeta,
  setSyncMeta,
  upsertMany,
} from "@/platform/indexed-db/crud";

import type { StoreName } from "@/platform/indexed-db/config";
import { CLIENT_TIMEOUT_MS, isOutageStatus } from "@/shared/application/outage";

type PullSyncResult =
  | { status: "offline" | "signed-out" | "unreachable" }
  // `stores` lists only those where something changed.
  | { errors: number; status: "done"; stores: StoreName[]; synced: number };

// Ask again for the last minute: rows can be committed slightly out of order.
const CURSOR_OVERLAP_MS = 60_000;

// In the order they are needed: what the forms and the main pages are built
// from first, then the rest, then the history, which is by far the largest.
const SYNC_TARGETS = [
  { apiPath: "/api/accounts", store: "accounts" },
  { apiPath: "/api/categories", store: "categories" },
  { apiPath: "/api/profiles", store: "profiles" },
  { apiPath: "/api/loans", store: "loans" },
  { apiPath: "/api/loans/raw", store: "loan_rows" },
  { apiPath: "/api/debts", store: "debts" },
  { apiPath: "/api/subscriptions", store: "subscriptions" },
  { apiPath: "/api/budgets", store: "budgets" },
  { apiPath: "/api/goals", store: "goals" },
  { apiPath: "/api/projects", store: "projects" },
  { apiPath: "/api/wishlist", store: "wishlist" },
  { apiPath: "/api/schedules", store: "recurring_rules" },
  { apiPath: "/api/scheduler", store: "scheduled_events" },
  { apiPath: "/api/notifications", store: "notifications" },
  { apiPath: "/api/device-tokens", store: "device_tokens" },
  { apiPath: "/api/insights/settings", store: "notification_settings" },
  { apiPath: "/api/transactions", store: "transactions" },
] as const satisfies ReadonlyArray<{ apiPath: string; store: StoreName }>;

// How many downloads run at once after the first.
const PARALLEL = 6;

type Target = (typeof SYNC_TARGETS)[number];

export async function pullSync(): Promise<PullSyncResult> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { status: "offline" };
  }

  let synced = 0;
  let errors = 0;
  let signedOut = false;
  let unreachable = false;
  const stores: StoreName[] = [];

  async function pull(target: Target) {
    try {
      await setSyncMeta(target.store, { error: null, status: "syncing" });

      const meta = await getSyncMeta(target.store);
      const url = meta.lastSyncedAt
        ? `${target.apiPath}?since=${encodeURIComponent(meta.lastSyncedAt)}`
        : target.apiPath;
      const startedAt = Date.now();
      const response = await fetch(url, {
        signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS),
      });

      if (response.status === 401) {
        signedOut = true;
        return;
      }

      if (isOutageStatus(response.status)) {
        unreachable = true;
        return;
      }

      if (!response.ok) {
        throw new Error(`Failed to sync ${target.store}`);
      }

      const payload = await response.json();
      const rows = Array.isArray(payload) ? payload : [payload].filter(Boolean);
      const deleted = rows.filter(hasDeletedAt);
      const active = rows.filter((row) => !hasDeletedAt(row));

      for (const row of deleted) {
        await deleteOne(target.store, String(row.id));
      }

      if (active.length > 0) {
        await upsertMany(target.store, active as never[]);
      }

      await setSyncMeta(target.store, {
        error: null,
        lastSyncedAt: nextCursor(response, startedAt),
        status: "idle",
      });
      synced++;
      if (rows.length > 0) {
        stores.push(target.store);
      }
    } catch (error) {
      // No answer to the first request: the rest would only wait too.
      if (target === SYNC_TARGETS[0] && isNoAnswer(error)) unreachable = true;
      errors++;
      await setSyncMeta(target.store, {
        error: error instanceof Error ? error.message : "Unknown error",
        status: "error",
      });
    }
  }

  // The first request goes alone: it renews the session when needed and finds
  // out about a sign-out before the others start.
  const [first, ...rest] = SYNC_TARGETS;
  await pull(first);

  for (
    let i = 0;
    i < rest.length && !signedOut && !unreachable;
    i += PARALLEL
  ) {
    await Promise.all(rest.slice(i, i + PARALLEL).map(pull));
  }

  if (signedOut) return { status: "signed-out" };
  if (unreachable) return { status: "unreachable" };

  return { errors, status: "done", stores, synced };
}

function isNoAnswer(error: unknown) {
  return (
    error instanceof TypeError ||
    (error as { name?: string } | null)?.name === "TimeoutError"
  );
}

// The server's clock decides, so a wrong device clock cannot skip changes.
function nextCursor(response: Response, startedAt: number) {
  const serverTime = Date.parse(response.headers?.get("date") ?? "");
  const time = Number.isNaN(serverTime) ? startedAt : serverTime;

  return new Date(time - CURSOR_OVERLAP_MS).toISOString();
}

function hasDeletedAt(row: unknown): row is { deleted_at: string; id: string } {
  return (
    typeof row === "object" &&
    row !== null &&
    "deleted_at" in row &&
    Boolean(row.deleted_at)
  );
}
