"use client";

import * as React from "react";
import { Drawer } from "@/components/ui/drawer";

import { useAppUiState } from "@/lib/ui/use-app-ui-state";

type MobileFormDrawerProps = {
  trigger: React.ReactNode;
  title: string;
  children: React.ReactNode;
  modalId?: string;
};

export function MobileFormDrawer({
  trigger,
  title,
  children,
  modalId,
}: MobileFormDrawerProps) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const { activeModal, setActiveModal } = useAppUiState();

  const open = modalId ? activeModal === modalId : internalOpen;

  const handleOpen = () => {
    if (modalId) {
      setActiveModal(modalId);
    } else {
      setInternalOpen(true);
    }
  };

  const handleClose = () => {
    if (modalId) {
      setActiveModal(null);
    } else {
      setInternalOpen(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="inline-block sm:hidden cursor-pointer touch-manipulation border-0 bg-transparent p-0"
      >
        {trigger}
      </button>
      <Drawer open={open} onClose={handleClose} title={title}>
        <div className="pt-2">{children}</div>
      </Drawer>
    </>
  );
}
