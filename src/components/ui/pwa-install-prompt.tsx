"use client";

import { useState, useSyncExternalStore } from "react";
import { DownloadIcon, ShareIcon, PlusSquareIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { OpenAppButton } from "@/components/ui/open-app-button";
import { useInstalledApp } from "@/lib/pwa/use-installed-app";
import { usePWA } from "@/lib/pwa/use-pwa";
import { promptInstall } from "@/platform/pwa/install";
import { Drawer } from "@/components/ui/drawer";
import { triggerHaptic } from "@/lib/haptics";

const never = () => () => {};

export function PwaInstallPrompt({
  variant = "drawer",
}: {
  // "button" is offered even when the browser cannot install on its own, and
  // then explains how to do it by hand.
  variant?: "drawer" | "banner" | "header" | "grid" | "button";
}) {
  const { isInstallable, isStandalone, isIOS } = usePWA();
  const installed = useInstalledApp();
  const [showSteps, setShowSteps] = useState(false);
  const onClient = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

  if (installed) return <OpenAppButton variant={variant} />;

  // An iPhone has no install prompt, so the header explains the steps there.
  const offered = isInstallable || (variant === "header" && isIOS);
  // Hidden by CSS for the button, so the server and browser render the same.
  if (variant !== "button" && (!onClient || isStandalone || !offered)) {
    return null;
  }

  const handleInstallClick = async () => {
    triggerHaptic(20);
    if (isIOS || !(await promptInstall()).available) setShowSteps(true);
  };

  const stepsDrawer = (
    <Drawer
      open={showSteps}
      onClose={() => setShowSteps(false)}
      title="Install App"
    >
      <div className="flex flex-col gap-5 pt-4 pb-8 px-2 text-center">
        <div className="mx-auto bg-muted p-4 rounded-full mb-2">
          <DownloadIcon className="size-8 text-primary" />
        </div>
        <h3 className="text-xl font-bold">Install WalletShelf</h3>
        <p className="text-muted-foreground text-sm px-4">
          Install this app on your home screen for quick, native access and
          offline support.
        </p>
        {isIOS ? (
          <ol className="text-left mt-4 flex flex-col gap-4 bg-muted/30 p-4 rounded-xl border border-border/50">
            <li className="flex items-center gap-3">
              <div className="bg-background border p-2 rounded-lg shadow-sm">
                <ShareIcon className="size-5 text-primary" />
              </div>
              <span className="text-sm font-medium">
                1. Tap the Share button at the bottom of Safari.
              </span>
            </li>
            <li className="flex items-center gap-3">
              <div className="bg-background border p-2 rounded-lg shadow-sm">
                <PlusSquareIcon className="size-5 text-foreground" />
              </div>
              <span className="text-sm font-medium">
                2. Tap <strong>Add to Home Screen</strong>.
              </span>
            </li>
          </ol>
        ) : (
          <p className="bg-muted/30 border-border/50 mt-4 rounded-xl border p-4 text-sm">
            Open your browser menu and choose <strong>Install app</strong> or{" "}
            <strong>Add to Home screen</strong>. If it is already installed,
            open it from your apps.
          </p>
        )}
        <Button className="mt-4 w-full" onClick={() => setShowSteps(false)}>
          Got it
        </Button>
      </div>
    </Drawer>
  );

  if (variant === "button") {
    return (
      <>
        <Button
          className="h-12 px-6 text-base sm:self-start [@media(display-mode:standalone)]:hidden"
          onClick={handleInstallClick}
          type="button"
          variant="outline"
        >
          <DownloadIcon data-icon="inline-start" />
          Install app
        </Button>
        {stepsDrawer}
      </>
    );
  }

  if (variant === "banner") {
    return (
      <>
        <div className="mt-6 border border-teal-500/30 bg-teal-500/10 rounded-xl p-4 flex flex-col items-center text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-teal-500" />
          <h4 className="font-bold text-sm mb-1 text-teal-800 dark:text-teal-200">
            Get the Native Experience
          </h4>
          <p className="text-xs text-muted-foreground mb-3">
            Install on your home screen for quick access.
          </p>
          <Button
            size="sm"
            onClick={handleInstallClick}
            className="w-full gap-2 rounded-full bg-teal-600 hover:bg-teal-700 text-white shadow-md shadow-teal-900/20"
          >
            <DownloadIcon className="size-4" />
            Install App
          </Button>
        </div>
        {stepsDrawer}
      </>
    );
  }

  if (variant === "header") {
    return (
      <>
        <Button
          onClick={handleInstallClick}
          size="icon"
          variant="ghost"
          aria-label="Install App"
          className="inline-flex"
        >
          <DownloadIcon className="size-4" />
        </Button>
        {stepsDrawer}
      </>
    );
  }

  if (variant === "grid") {
    return (
      <>
        <button
          type="button"
          onClick={handleInstallClick}
          aria-label="Download App"
          className="active:scale-95 hover:bg-muted flex flex-col items-center justify-center gap-2 rounded-2xl border p-4 text-center transition-all duration-100 bg-background text-muted-foreground hover:text-foreground border-border cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <DownloadIcon className="size-5 text-teal-700" />
          <span className="text-[0.72rem] font-semibold leading-tight">
            Download
          </span>
        </button>
        {stepsDrawer}
      </>
    );
  }

  // Drawer variant (for the "More" menu)
  return (
    <>
      <Button
        variant="secondary"
        onClick={handleInstallClick}
        className="w-full justify-start gap-3 h-12 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 hover:bg-teal-100 border border-teal-200 dark:border-teal-800 shadow-sm"
      >
        <DownloadIcon className="size-5" />
        <span className="font-semibold">Install App</span>
      </Button>
      {stepsDrawer}
    </>
  );
}
