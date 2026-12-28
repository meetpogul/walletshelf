"use client";

import { useQuery } from "@tanstack/react-query";

import { getQueuedMutations } from "./queue-manager";

import type { QueuedMutation } from "@/platform/indexed-db/config";

const NONE: QueuedMutation[] = [];

// Changes made on this device that the server copy does not include yet.
export function useOutbox() {
  const { data = NONE } = useQuery({
    queryKey: ["_mutation_queue"],
    queryFn: () => getQueuedMutations().catch(() => NONE),
    refetchInterval: 1000,
    networkMode: "always",
  });

  return data;
}
