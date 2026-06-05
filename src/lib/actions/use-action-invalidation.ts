"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";

import type { ActionState } from "./state";

export function useActionInvalidation(
  state: ActionState,
  keys: readonly unknown[][],
) {
  const queryClient = useQueryClient();
  const prevOk = useRef(state.ok);

  useEffect(() => {
    if (state.ok && !prevOk.current) {
      for (const key of keys) {
        queryClient.invalidateQueries({ queryKey: key });
      }
    }

    prevOk.current = state.ok;
  }, [keys, queryClient, state.ok]);
}
