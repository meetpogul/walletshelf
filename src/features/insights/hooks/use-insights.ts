"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { fetchJson } from "@/lib/query/use-indexed-query";
import { readAll, readOne, writeAll } from "@/platform/indexed-db/crud";

import type { InsightsOverview, NotificationSettings } from "../domain/types";

export function useInsights() {
  const [cachedData, setCachedData] = useState<InsightsOverview>();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;

    readOne("insights_overview", "current")
      .then((record) => {
        if (!active) {
          return;
        }

        setCachedData(record?.value);
        setHydrated(true);
      })
      .catch(() => {
        if (active) {
          setHydrated(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const query = useQuery({
    enabled: hydrated,
    initialData: cachedData,
    queryKey: ["insights"],
    queryFn: async () => {
      const overview = await fetchJson<InsightsOverview>("/api/insights");
      await writeAll("insights_overview", [{ id: "current", value: overview }]);

      return overview;
    },
  });

  return { ...query, hydrated };
}

export function useNotificationSettings() {
  const [cachedData, setCachedData] = useState<NotificationSettings | null>();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;

    readAll("notification_settings")
      .then((settings) => {
        if (!active) {
          return;
        }

        setCachedData(settings[0] ?? null);
        setHydrated(true);
      })
      .catch(() => {
        if (active) {
          setHydrated(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return useQuery({
    enabled: hydrated,
    initialData: cachedData,
    queryKey: ["insights", "settings"],
    queryFn: async () => {
      const settings = await fetchJson<NotificationSettings | null>(
        "/api/insights/settings",
      );

      await writeAll("notification_settings", settings ? [settings] : []);

      return settings;
    },
  });
}
