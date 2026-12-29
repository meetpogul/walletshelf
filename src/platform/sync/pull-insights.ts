"use client";

import { readOne, writeAll } from "@/platform/indexed-db/crud";
import { CLIENT_TIMEOUT_MS } from "@/shared/application/outage";

import type { StoreName } from "@/platform/indexed-db/config";
import type { QueryClient } from "@tanstack/react-query";

// The figures on the Insights page are worked out from these lists.
const SOURCES: StoreName[] = [
  "accounts",
  "budgets",
  "categories",
  "debts",
  "goals",
  "loan_rows",
  "loans",
  "notification_settings",
  "recurring_rules",
  "transactions",
];

let fetchedSinceOpening = false;

// Insights are one answer from the server rather than a list, so they are kept
// apart: once each time the app is opened, and again when a source changes.
export async function pullInsights(
  queryClient: QueryClient,
  changed: StoreName[],
) {
  try {
    const stale = changed.some((store) => SOURCES.includes(store));
    const saved = await readOne("insights_overview", "current");
    if (saved && fetchedSinceOpening && !stale) return;

    const response = await fetch("/api/insights", {
      signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS),
    });
    if (!response.ok) return;

    const overview = await response.json();
    await writeAll("insights_overview", [{ id: "current", value: overview }]);
    queryClient.setQueryData(["insights"], overview);
    fetchedSinceOpening = true;
  } catch {
    // The saved copy stays; the next download tries again.
  }
}
