"use client";

import { pullInsights } from "./pull-insights";
import { pullSync } from "./pull-sync";
import { pushSync } from "./push-sync";
import { getQueuedMutations, removeAppliedMutations } from "./queue-manager";
import { setSyncState } from "./sync-state";

import type { QueryClient, QueryKey } from "@tanstack/react-query";

const STORE_QUERY_ROOTS: Record<string, string[]> = {
  accounts: ["accounts"],
  budgets: ["budgets"],
  categories: ["categories"],
  debts: ["debts"],
  device_tokens: ["device-tokens"],
  goals: ["goals"],
  insights_overview: ["insights"],
  loan_payments: ["loans"],
  loan_rows: ["loans"],
  loans: ["loans"],
  notification_settings: ["insights"],
  notifications: ["notifications"],
  profiles: ["profiles"],
  projects: ["projects"],
  recurring_rules: ["schedules"],
  scheduled_events: ["scheduled-events"],
  subscriptions: ["subscriptions"],
  transactions: ["transactions"],
  wishlist: ["wishlist"],
};

// Pages mount often; downloading everything again each time is wasteful and
// runs into the server's request limit.
const PULL_INTERVAL_MS = 30_000;
const APPLIED_ROOTS = new Set(["accounts", "transactions"]);

let sending: Promise<boolean> | null = null;
let sendAgain = false;
let pulling: Promise<void> | null = null;
let lastPullAt = 0;
let pagesWarmed = false;
let retryTimer: ReturnType<typeof setTimeout> | undefined;

// How soon to try again when a change could not be sent yet.
const RETRY_MS = 10_000;

// Sends first, then downloads. The two are locked separately, so an entry saved
// during a slow download does not wait for it.
export async function runSync(queryClient: QueryClient, force = false) {
  setSyncState({ syncing: true });
  try {
    if (await send(queryClient)) {
      await download(queryClient, force);
    }
  } finally {
    if (!sending && !pulling) setSyncState({ syncing: false });
  }
}

// Only one send at a time; a request made meanwhile causes one more round.
function send(queryClient: QueryClient) {
  if (sending) {
    sendAgain = true;
    return sending;
  }

  sending = (async () => {
    try {
      let reachable;
      do {
        sendAgain = false;
        reachable = await sendOnce(queryClient);
      } while (sendAgain);

      return reachable;
    } finally {
      sending = null;
    }
  })();

  return sending;
}

async function sendOnce(queryClient: QueryClient) {
  const push = await pushSync();
  clearTimeout(retryTimer);
  // Also when the browser says online but the server cannot be reached.
  const unreachable =
    push.status === "unreachable" ||
    (push.status === "offline" && navigator.onLine);
  const retry = push.status === "done" ? push.delayed : unreachable;
  if (retry) {
    retryTimer = setTimeout(() => void runSync(queryClient), RETRY_MS);
  }
  if (push.status !== "done") {
    setSyncState({ needsSignIn: push.status === "signed-out", unreachable });
    return false;
  }

  setSyncState({ needsSignIn: false });
  // An empty outbox proves nothing; only something saved does.
  if (push.synced > 0) setSyncState({ unreachable: false });
  // The server holds something newer than this device: fetch it now.
  if (push.skipped) lastPullAt = 0;
  await showAppliedChanges(queryClient);
  // Before the long download, so the pages are kept soon after opening.
  warmOfflinePages();

  return true;
}

function download(queryClient: QueryClient, force: boolean) {
  if (pulling) return pulling;
  if (!force && Date.now() - lastPullAt < PULL_INTERVAL_MS) return;

  pulling = (async () => {
    try {
      const pull = await pullSync();
      if (pull.status !== "done") {
        const unreachable = pull.status === "unreachable";
        setSyncState({
          needsSignIn: pull.status === "signed-out",
          unreachable,
        });
        if (unreachable) {
          clearTimeout(retryTimer);
          retryTimer = setTimeout(() => void runSync(queryClient), RETRY_MS);
        }
        return;
      }
      setSyncState({ unreachable: false });
      // Lists that failed while the server was away load again by themselves.
      void queryClient.refetchQueries({
        predicate: (query) => query.state.status === "error",
      });

      lastPullAt = Date.now();
      const roots = new Set(
        pull.stores.flatMap((store) => STORE_QUERY_ROOTS[store] ?? []),
      );
      for (const root of roots) {
        void queryClient.invalidateQueries({ queryKey: [root] });
      }
      await pullInsights(queryClient, pull.stores);
    } finally {
      pulling = null;
    }
  })();

  return pulling;
}

// Fetch the server's copy first, then drop the local one, so a saved entry
// never disappears from the screen in between.
async function showAppliedChanges(queryClient: QueryClient) {
  const queued = await getQueuedMutations();
  if (!queued.some((mutation) => mutation.status === "applied")) {
    return;
  }

  try {
    await queryClient.refetchQueries(
      { predicate: (query) => isListQuery(query.queryKey) },
      { throwOnError: true },
    );
  } catch {
    // Keep showing the local copy; the next run tries again.
    return;
  }

  await removeAppliedMutations();
  await queryClient.invalidateQueries({ queryKey: ["_mutation_queue"] });
}

function isListQuery([root, detail]: QueryKey) {
  return APPLIED_ROOTS.has(String(root)) && typeof detail !== "string";
}

// The pages kept on the device, so each opens without a network.
const OFFLINE_PAGES = [
  "/dashboard",
  "/transactions",
  "/accounts",
  "/budgets",
  "/categories",
  "/planning",
  "/advanced-finance",
  "/insights",
  "/settings",
];

// A save cut short by a lost network is not finished, and the app may stay open
// for days: ask again when the network returns.
export function savePagesAgain() {
  pagesWarmed = false;
}

function warmOfflinePages() {
  if (pagesWarmed || typeof navigator === "undefined") return;

  pagesWarmed = true;
  // `ready` rather than `controller`: on the first visit the worker may not
  // control this page yet. Not awaited, as it never settles without a worker.
  void navigator.serviceWorker?.ready.then((registration) =>
    registration.active?.postMessage({
      type: "WARM_PAGES",
      urls: OFFLINE_PAGES,
    }),
  );
}
