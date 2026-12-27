"use client";

import * as React from "react";

// Open dialogs, newest last: only the top one answers the keyboard.
const stack: object[] = [];

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

// Escape closes, Tab stays inside, the page behind holds still, and focus goes
// back where it was afterwards.
export function useDialogBehaviour({
  open,
  onClose,
  panelRef,
}: {
  open: boolean;
  onClose: () => void;
  panelRef: React.RefObject<HTMLElement | null>;
}) {
  const close = React.useRef(onClose);
  React.useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  React.useEffect(() => {
    if (!open) return;

    const entry = {};
    const returnTo = document.activeElement as HTMLElement | null;
    stack.push(entry);
    document.body.style.overflow = "hidden";

    const frame = requestAnimationFrame(() => {
      const panel = panelRef.current;
      // A field with autoFocus keeps it.
      if (panel && !panel.contains(document.activeElement)) panel.focus();
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (stack.at(-1) !== entry) return;
      if (event.key === "Escape") {
        // An open dropdown takes Escape for itself.
        if ((event.target as Element).closest?.("option")) return;
        close.current();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;

      const items = [
        ...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
      ];
      const first = items[0];
      const last = items.at(-1);
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === panelRef.current)) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      stack.splice(stack.indexOf(entry), 1);
      if (stack.length === 0) document.body.style.overflow = "";
      returnTo?.focus?.();
    };
  }, [open, panelRef]);
}
