"use client";

import {
  QueryClient,
  QueryClientProvider,
  type QueryClientConfig,
} from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import { initNativePlatform } from "@/lib/native";

const queryClientConfig: QueryClientConfig = {
  defaultOptions: {
    queries: {
      staleTime: 60_000, // 1 min default (was 30s — too aggressive)
      gcTime: 1000 * 60 * 60 * 4, // 4h in-memory (was 1h)
      refetchOnWindowFocus: "always",
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10_000),
    },
  },
};

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient(queryClientConfig));

  useEffect(() => {
    initNativePlatform().catch((err) => {
      console.error("Failed to initialize native platform:", err);
    });
  }, []);

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
