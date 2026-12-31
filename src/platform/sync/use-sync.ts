"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";

import { addNetworkListener, getNetworkStatus } from "@/lib/native";

import { OUTBOX_CHANGED_EVENT } from "./queue-manager";
import { runSync, savePagesAgain } from "./run-sync";
import {
  getServerSyncState,
  getSyncState,
  subscribeToSyncState,
} from "./sync-state";

export function useSync() {
  const queryClient = useQueryClient();
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  const state = useSyncExternalStore(
    subscribeToSyncState,
    getSyncState,
    getServerSyncState,
  );

  const sync = useCallback(
    (force = false) => runSync(queryClient, force).catch(() => undefined),
    [queryClient],
  );

  useEffect(() => {
    const id = setTimeout(() => void sync(), 300);
    const onChange = () => {
      void queryClient.invalidateQueries({ queryKey: ["_mutation_queue"] });
      void sync();
    };
    window.addEventListener(OUTBOX_CHANGED_EVENT, onChange);

    return () => {
      clearTimeout(id);
      window.removeEventListener(OUTBOX_CHANGED_EVENT, onChange);
    };
  }, [queryClient, sync]);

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
        savePagesAgain();
        void sync(true);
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

  // So is moving between pages of an app left open. Both wait out the usual gap.
  const pathname = usePathname();
  useEffect(() => {
    void sync();
  }, [pathname, sync]);

  // Coming back to the app is when the other device's entries matter.
  useEffect(() => {
    const handler = () => {
      if (document.visibilityState === "visible") {
        void sync();
      }
    };

    document.addEventListener("visibilitychange", handler);

    return () => document.removeEventListener("visibilitychange", handler);
  }, [sync]);

  useEffect(() => {
    const id = setInterval(() => void sync(true), 60_000);

    return () => clearInterval(id);
  }, [sync]);

  useEffect(() => {
    const serviceWorker = navigator.serviceWorker;

    if (!serviceWorker) {
      return;
    }

    const handler = (event: MessageEvent) => {
      if (event.data?.type === "SYNC_REQUESTED") {
        void sync(true);
      }
    };

    serviceWorker.addEventListener("message", handler);

    return () => serviceWorker.removeEventListener("message", handler);
  }, [sync]);

  return { ...state, isOnline, sync };
}
