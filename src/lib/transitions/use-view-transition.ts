"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

/**
 * A router wrapper that uses the View Transitions API for smooth
 * page-to-page crossfade animations. Falls back to standard navigation
 * in browsers that don't support the API.
 *
 * Usage:
 *   const { push } = useViewTransitionRouter();
 *   <button onClick={() => push("/budgets")}>Go</button>
 */
export function useViewTransitionRouter() {
  const router = useRouter();

  const push = useCallback(
    (href: string) => {
      const doc = document as Document & {
        startViewTransition?: (callback: () => void) => void;
      };

      if (!doc.startViewTransition) {
        router.push(href);
        return;
      }

      doc.startViewTransition(() => {
        router.push(href);
      });
    },
    [router],
  );

  const replace = useCallback(
    (href: string) => {
      const doc = document as Document & {
        startViewTransition?: (callback: () => void) => void;
      };

      if (!doc.startViewTransition) {
        router.replace(href);
        return;
      }

      doc.startViewTransition(() => {
        router.replace(href);
      });
    },
    [router],
  );

  return { back: router.back, push, replace };
}
