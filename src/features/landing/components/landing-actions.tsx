"use client";

import { ArrowRightIcon, SquareArrowOutUpRightIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { PwaInstallPrompt } from "@/components/ui/pwa-install-prompt";
import { useInstalledApp } from "@/lib/pwa/use-installed-app";
import { APP_ROUTES } from "@/shared/constants/routes";

export function LandingActions() {
  const installed = useInstalledApp();

  if (installed) {
    return (
      <div className="flex flex-col gap-2">
        <Button asChild className="h-12 px-6 text-base sm:self-start">
          {/* A link that asks for a new window is what the browser hands to the
              installed app; one that stays in the tab is not. */}
          <Link href={APP_ROUTES.dashboard} rel="noopener" target="_blank">
            Open app
            <SquareArrowOutUpRightIcon data-icon="inline-end" />
          </Link>
        </Button>
        <p className="text-muted-foreground text-sm">
          If it opens in the browser, use the WalletShelf icon on your device.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Button asChild className="group h-12 px-6 text-base">
        <Link href={APP_ROUTES.dashboard}>
          Open web app
          <ArrowRightIcon
            className="transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
            data-icon="inline-end"
          />
        </Link>
      </Button>
      <PwaInstallPrompt variant="button" />
    </div>
  );
}
