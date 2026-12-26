"use client";

import * as React from "react";
import { PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { useAppUiState } from "@/lib/ui/use-app-ui-state";

// Below this width the side form is hidden, so the drawer holds the form.
const NARROW = "(max-width: 1279px)";

type MobileFormDrawerProps = {
  title: string;
  // What the button adds, such as "account".
  noun: string;
  children: React.ReactNode;
  modalId?: string;
  // Set while an item is being edited: where to go once the form is closed.
  closeHref?: string;
};

export function MobileFormDrawer({
  title,
  noun,
  children,
  modalId,
  closeHref,
}: MobileFormDrawerProps) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const { activeModal, setActiveModal } = useAppUiState();
  const narrow = React.useSyncExternalStore(
    subscribeToWidth,
    isNarrow,
    () => false,
  );

  const open =
    (modalId ? activeModal === modalId : internalOpen) ||
    Boolean(closeHref && narrow);

  const setOpen = (next: boolean) => {
    if (modalId) {
      setActiveModal(next ? modalId : null);
    } else {
      setInternalOpen(next);
    }
  };

  const handleClose = () => {
    setOpen(false);
    // The router follows history changes, so this also drops the edited item.
    if (closeHref) window.history.replaceState(null, "", closeHref);
  };

  return (
    <>
      <Button
        aria-label={`Add ${noun}`}
        className="xl:hidden"
        onClick={() => setOpen(true)}
        type="button"
      >
        <PlusIcon data-icon="inline-start" />
        <span>
          Add<span className="hidden sm:inline"> {noun}</span>
        </span>
      </Button>
      <Drawer open={open} onClose={handleClose} title={title}>
        <div className="pt-2">{children}</div>
      </Drawer>
    </>
  );
}

function subscribeToWidth(onChange: () => void) {
  const query = window.matchMedia?.(NARROW);
  query?.addEventListener("change", onChange);

  return () => query?.removeEventListener("change", onChange);
}

function isNarrow() {
  return Boolean(window.matchMedia?.(NARROW).matches);
}
