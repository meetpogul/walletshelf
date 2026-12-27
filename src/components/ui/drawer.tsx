"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { XIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { triggerHaptic } from "@/lib/haptics";
import { useDialogBehaviour } from "@/components/ui/use-dialog-behaviour";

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
  const panelRef = React.useRef<HTMLDivElement>(null);
  const visible = mounted || open;

  React.useEffect(() => {
    if (open) {
      triggerHaptic(20);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMounted(true);
    } else {
      const timer = setTimeout(() => setMounted(false), 300); // Wait for slide animation
      return () => clearTimeout(timer);
    }
  }, [open]);

  useDialogBehaviour({ open, onClose, panelRef });

  if (!visible) return null;

  // Rendered on the body, so a sheet opened from inside another sheet still
  // covers the whole screen.
  return createPortal(
    <div
      className={cn(
        "fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-4",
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
          "bg-background border-border shadow-2xl relative z-10 flex w-full max-w-lg flex-col rounded-t-[24px] border-t px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 transition-all duration-300 ease-out max-h-[94dvh] sm:max-h-[90dvh] sm:rounded-2xl sm:border sm:pb-4 outline-none",
          open
            ? "translate-y-0"
            : "translate-y-full sm:translate-y-4 sm:opacity-0",
          className,
        )}
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={title ?? "Drawer Dialog"}
        tabIndex={-1}
      >
        {/* Handle bar */}
        <div
          className="bg-muted-foreground/20 mx-auto mb-1 h-1.5 w-12 shrink-0 rounded-full cursor-pointer hover:bg-muted-foreground/30 sm:hidden"
          onClick={onClose}
          data-testid="drawer-handle"
        />

        {/* Header */}
        <div className="mb-1 flex items-center justify-between gap-4">
          {title ? (
            <h2 className="min-w-0 truncate text-lg font-semibold tracking-tight">
              {title}
            </h2>
          ) : (
            <div />
          )}
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground hover:bg-muted flex size-11 shrink-0 items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Close drawer"
            data-testid="drawer-close"
            type="button"
          >
            <XIcon className="size-4" />
          </button>
        </div>

        {/* Scrollable body. A form's closing button stays in reach. */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-0.5 [&_form>button:last-child]:sticky [&_form>button:last-child]:bottom-0 [&_form>button:last-child]:z-10 [&_form>button:last-child]:shrink-0 [&_form>button:last-child]:shadow-[0_0_0_6px_var(--background)]">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
