"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";

import type { ActionState } from "./state";

export function useActionInvalidation(
  state: ActionState,
  keys: readonly unknown[][],
) {
  const queryClient = useQueryClient();
  // Each result is a new object. Comparing `ok` alone would miss every
  // successful save after the first one in the same form.
  const handled = useRef(state);

  useEffect(() => {
    if (handled.current === state) return;
    handled.current = state;
    if (!state.ok) return;

    for (const key of keys) {
      queryClient.invalidateQueries({ queryKey: key });
    }
  }, [keys, queryClient, state]);
}
