"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { FormDoneContext } from "@/lib/actions/form-done";
import { useAppUiState } from "@/lib/ui/use-app-ui-state";
import { announce } from "@/platform/sync/sync-state";

type FormSheetProps = {
  title: string;
  // What the button adds, such as "account".
  noun: string;
  children: React.ReactNode;
  modalId?: string;
  // Set while an item is being edited: where to go once the form is closed.
  closeHref?: string;
};

// The one way every page adds or edits: a popup, or a bottom sheet on phones.
export function FormSheet({
  title,
  noun,
  children,
  modalId,
  closeHref,
}: FormSheetProps) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const { activeModal, setActiveModal } = useAppUiState();
  const open =
    (modalId ? activeModal === modalId : internalOpen) || Boolean(closeHref);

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

  const done = (message: string) => {
    handleClose();
    if (message) announce(message);
  };

  return (
    <>
      <Button
        aria-label={`Add ${noun}`}
        onClick={() => setOpen(true)}
        type="button"
      >
        <PlusIcon data-icon="inline-start" />
        <span>
          Add<span className="hidden sm:inline"> {noun}</span>
        </span>
      </Button>
      <Drawer open={open} onClose={handleClose} title={title}>
        <FormDoneContext.Provider value={done}>
          <div className="pt-2">{children}</div>
        </FormDoneContext.Provider>
      </Drawer>
    </>
  );
}

// The same sheet for a form that has its own address, over the page behind it.
export function RouteSheet({
  title,
  closeTo,
  children,
  mayClose,
}: {
  title: string;
  closeTo: string;
  children: React.ReactNode;
  // Asked when the user closes it; saving and deleting close without asking.
  mayClose?: () => boolean;
}) {
  const router = useRouter();
  const close = () => router.push(closeTo);
  const done = (message: string) => {
    if (message) announce(message);
    close();
  };

  return (
    <Drawer
      open
      onClose={() => {
        if (!mayClose || mayClose()) close();
      }}
      title={title}
    >
      <FormDoneContext.Provider value={done}>
        <div className="flex flex-col gap-3 pt-2">{children}</div>
      </FormDoneContext.Provider>
    </Drawer>
  );
}
