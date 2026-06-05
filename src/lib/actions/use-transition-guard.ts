"use client";

import { useCallback, useRef, useTransition } from "react";

/**
 * Wraps an async action so it can only run once at a time.
 * Prevents double-click / rapid-fire issues on buttons that trigger
 * server actions, deletes, toggles, etc.
 *
 * Usage:
 *   const { execute, isPending } = useTransitionGuard(myAction);
 *   <button onClick={execute} disabled={isPending}>Do thing</button>
 */
export function useTransitionGuard<TArgs extends unknown[]>(
  action: (...args: TArgs) => void | Promise<void>,
) {
  const [isPending, startTransition] = useTransition();
  const guardRef = useRef(false);

  const execute = useCallback(
    (...args: TArgs) => {
      if (guardRef.current || isPending) return;
      guardRef.current = true;

      startTransition(async () => {
        try {
          await action(...args);
        } finally {
          guardRef.current = false;
        }
      });
    },
    [action, isPending, startTransition],
  );

  return { execute, isPending };
}
