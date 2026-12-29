"use client";

import { Loader2Icon } from "lucide-react";
import { useLinkStatus } from "next/link";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

/**
 * A link's icon, which spins from the tap until the page is there, with a bar
 * along the top. Must be drawn inside a `Link`.
 */
export function LinkPendingIcon({
  icon: Icon,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>;
  className?: string;
}) {
  const { pending } = useLinkStatus();
  if (!pending) return <Icon className={className} />;

  return (
    <>
      <Loader2Icon aria-hidden className={cn(className, "animate-spin")} />
      {createPortal(
        <div aria-label="Loading page" className="nav-progress" role="status">
          <div className="nav-progress-bar" />
        </div>,
        document.body,
      )}
    </>
  );
}
