"use client";

import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { ROUTE_PREFETCH_MAP } from "./prefetch-map";
import { fetchJson } from "./use-indexed-query";

const STALE_THRESHOLD = 60_000; // 1 minute

// Cache names that differ from their address.
const API_PATHS: Record<string, string> = {
  "scheduled-events": "/api/scheduler",
};

/**
 * Returns a function that prefetches the React Query data for a given route.
 * Call it on pointer-enter (desktop) or intersection (mobile).
 *
 * Only prefetches if the cached data is stale or missing — avoids
 * unnecessary network requests for recently fetched data.
 */
export function usePrefetchRoute() {
  const queryClient = useQueryClient();

  return useCallback(
    (href: string) => {
      const keys = ROUTE_PREFETCH_MAP[href];
      if (!keys) return;

      for (const key of keys) {
        const state = queryClient.getQueryState(key);

        // Skip if data was recently fetched
        if (
          state &&
          !state.isInvalidated &&
          state.dataUpdatedAt > Date.now() - STALE_THRESHOLD
        ) {
          continue;
        }

        queryClient.prefetchQuery({
          queryKey: key,
          queryFn: () => fetchJson(API_PATHS[key[0]] ?? `/api/${key[0]}`),
          staleTime: STALE_THRESHOLD,
        });
      }
    },
    [queryClient],
  );
}
