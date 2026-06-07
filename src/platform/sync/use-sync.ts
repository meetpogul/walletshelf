"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { addNetworkListener, getNetworkStatus } from "@/lib/native";

import { getPendingCount } from "./queue-manager";
import { pullSync } from "./pull-sync";
import { pushSync } from "./push-sync";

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

export function useSync() {
  const queryClient = useQueryClient();
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const syncPromiseRef = useRef<Promise<void> | null>(null);

  const refreshPendingCount = useCallback(async () => {
    setPendingCount(await getPendingCount().catch(() => 0));
  }, []);

  const sync = useCallback(() => {
    if (syncPromiseRef.current) {
      return syncPromiseRef.current;
    }

    const currentSync = (async () => {
      setSyncing(true);

      try {
        const pushResult = await pushSync();
        if (pushResult.status === "offline") {
          await refreshPendingCount();
          return;
        }

        const result = await pullSync();

        if (result.status === "done") {
          const roots = new Set(
            result.stores.flatMap((store) => STORE_QUERY_ROOTS[store] ?? []),
          );

          for (const root of roots) {
            queryClient.invalidateQueries({ queryKey: [root] });
          }
        }
        await refreshPendingCount();
      } finally {
        setSyncing(false);
        syncPromiseRef.current = null;
      }
    })();

    syncPromiseRef.current = currentSync;
    return currentSync;
  }, [queryClient, refreshPendingCount]);

  useEffect(() => {
    const windowWithIdleCallback = window as Window & {
      cancelIdleCallback?: (id: number) => void;
      requestIdleCallback?: (callback: IdleRequestCallback) => number;
    };

    if (windowWithIdleCallback.requestIdleCallback) {
      const id = windowWithIdleCallback.requestIdleCallback(() => {
        void sync();
      });

      return () => windowWithIdleCallback.cancelIdleCallback?.(id);
    }

    const id = setTimeout(sync, 1500);

    return () => clearTimeout(id);
  }, [sync]);

  useEffect(() => {
    let active = true;
    let removeListener: (() => void) | undefined;

    void getNetworkStatus().then((connected) => {
      if (active) {
        setIsOnline(connected);
      }
    });

    void addNetworkListener((connected) => {
      if (!active) {
        return;
      }

      setIsOnline(connected);
      if (connected) {
        void sync().then(() => {
          if (navigator.onLine) {
            void sync();
          }
        });
      }
    }).then((remove) => {
      if (active) {
        removeListener = remove;
      } else {
        remove();
      }
    });

    return () => {
      active = false;
      removeListener?.();
    };
  }, [sync]);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const handler = () => {
      if (document.visibilityState === "visible") {
        clearTimeout(timeout);
        timeout = setTimeout(sync, 5000);
      }
    };

    document.addEventListener("visibilitychange", handler);

    return () => {
      document.removeEventListener("visibilitychange", handler);
      clearTimeout(timeout);
    };
  }, [sync]);

  useEffect(() => {
    const id = setInterval(sync, 5 * 60 * 1000);

    return () => clearInterval(id);
  }, [sync]);

  useEffect(() => {
    const serviceWorker = navigator.serviceWorker;

    if (!serviceWorker) {
      return;
    }

    const handler = (event: MessageEvent) => {
      if (event.data?.type === "SYNC_REQUESTED") {
        sync();
      }
    };

    serviceWorker.addEventListener("message", handler);

    return () => serviceWorker.removeEventListener("message", handler);
  }, [sync]);

  return { isOnline, pendingCount, sync, syncing };
}
