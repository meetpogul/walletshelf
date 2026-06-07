"use client";

import * as React from "react";
import { XIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { triggerHaptic } from "@/lib/haptics";

type DrawerProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;
};

export function Drawer({
  open,
  onClose,
  title,
  children,
  className,
}: DrawerProps) {
  const [mounted, setMounted] = React.useState(false);

  // Lock scroll when open
  React.useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
      triggerHaptic(20);
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  React.useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMounted(true);
    } else {
      const timer = setTimeout(() => setMounted(false), 300); // Wait for slide animation
      return () => clearTimeout(timer);
    }
  }, [open]);

  if (!mounted && !open) return null;

  return (
    <div
      className={cn(
        "fixed inset-0 z-[80] flex items-end justify-center",
        !open && "pointer-events-none",
      )}
    >
      {/* Backdrop */}
      <div
        className={cn(
          "absolute inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity duration-300 ease-out",
          open ? "opacity-100" : "opacity-0",
        )}
        onClick={onClose}
        aria-hidden="true"
        data-testid="drawer-backdrop"
      />

      {/* Drawer content */}
      <div
        className={cn(
          "bg-background border-border shadow-2xl relative z-10 flex w-full max-w-lg flex-col rounded-t-[24px] border-t px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-4 transition-transform duration-300 ease-out max-h-[92vh]",
          open ? "translate-y-0" : "translate-y-full",
          className,
        )}
        role="dialog"
        aria-modal="true"
        aria-label={title ?? "Drawer Dialog"}
      >
        {/* Handle bar */}
        <div
          className="bg-muted-foreground/20 mx-auto mb-4 h-1.5 w-12 shrink-0 rounded-full cursor-pointer hover:bg-muted-foreground/30"
          onClick={onClose}
          data-testid="drawer-handle"
        />

        {/* Header */}
        <div className="mb-4 flex items-center justify-between gap-4">
          {title ? (
            <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          ) : (
            <div />
          )}
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground hover:bg-muted flex size-8 items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Close drawer"
            data-testid="drawer-close"
          >
            <XIcon className="size-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto min-h-0">{children}</div>
      </div>
    </div>
  );
}
