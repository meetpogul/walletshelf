"use client";

import { SquareArrowOutUpRightIcon } from "lucide-react";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { appLink } from "@/lib/pwa/app-link";
import { APP_ROUTES } from "@/shared/constants/routes";

// Stands where an install button would, once the app is installed. Render it in
// the browser only.
export function OpenAppButton({
  variant,
}: {
  variant: "drawer" | "banner" | "header" | "grid" | "button";
}) {
  const pathname = usePathname();
  // The landing page is not part of the app.
  const link = appLink(pathname === "/" ? APP_ROUTES.dashboard : pathname);

  if (variant === "header") {
    return (
      <Button asChild size="icon" variant="ghost">
        <a {...link} aria-label="Open app">
          <SquareArrowOutUpRightIcon className="size-4" />
        </a>
      </Button>
    );
  }

  if (variant === "grid") {
    return (
      <a
        {...link}
        className="active:scale-95 hover:bg-muted bg-background text-muted-foreground hover:text-foreground border-border focus-visible:ring-ring flex flex-col items-center justify-center gap-2 rounded-2xl border p-4 text-center outline-none transition-all duration-100 focus-visible:ring-2"
      >
        <SquareArrowOutUpRightIcon className="text-primary size-5" />
        <span className="text-[0.72rem] font-semibold leading-tight">
          Open app
        </span>
      </a>
    );
  }

  return (
    <Button
      asChild
      className={
        variant === "button"
          ? "h-12 px-6 text-base sm:self-start"
          : "mt-6 h-12 w-full"
      }
      variant="outline"
    >
      <a {...link}>
        <SquareArrowOutUpRightIcon data-icon="inline-start" />
        Open app
      </a>
    </Button>
  );
}
