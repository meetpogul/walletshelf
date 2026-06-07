"use client";

import { useIndexedListQuery } from "@/lib/query/use-indexed-query";

export function useDeviceTokens() {
  return useIndexedListQuery({
    queryKey: ["device-tokens"],
    store: "device_tokens",
    url: "/api/device-tokens",
  });
}
