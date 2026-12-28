"use client";

import { useState, useSyncExternalStore } from "react";
import { DownloadIcon, SquareArrowOutUpRightIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { useInstalledApp } from "@/lib/pwa/use-installed-app";
import { usePWA } from "@/lib/pwa/use-pwa";
import { promptInstall } from "@/platform/pwa/install";

const ANSWERED = "ws-app-asked=1";
const ONE_WEEK = 60 * 60 * 24 * 7;
// Pages that are read in the browser; everything else is the app.
const NEVER_ASK = new Set(["/", "/privacy", "/terms"]);

const never = () => () => {};

/**
 * In a browser tab: offers the installed app, or offers to install it, and then
 * leaves the person alone for a week.
 */
export function AppPromptDrawer() {
  const installed = useInstalledApp();
  const { isInstallable, isStandalone, isIOS } = usePWA();
  const pathname = usePathname();
  // The cookie and the device are only known in the browser.
  const onClient = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  const [answeredNow, setAnsweredNow] = useState(false);

  // An iPhone cannot say whether it has the app, only how to add it.
  const offer = installed
    ? "open"
    : isInstallable || isIOS
      ? "install"
      : undefined;
  const open =
    onClient &&
    !isStandalone &&
    offer !== undefined &&
    !NEVER_ASK.has(pathname) &&
    !answeredNow &&
    !document.cookie.includes(ANSWERED);

  const answer = () => {
    document.cookie = `${ANSWERED}; path=/; max-age=${ONE_WEEK}; samesite=lax`;
    setAnsweredNow(true);
  };

  // A password link carries its token after the path, so that goes along.
  const address = open
    ? `${pathname}${window.location.search}${window.location.hash}`
    : pathname;

  return (
    <Drawer
      onClose={answer}
      open={open}
      title={offer === "open" ? "Open in the app?" : "Install WalletShelf?"}
    >
      <div className="flex flex-col gap-3 pt-2">
        <p className="text-muted-foreground text-sm">
          {offer === "open"
            ? "You have WalletShelf installed on this device."
            : isIOS
              ? "Tap the Share button, then Add to Home Screen. It opens faster and works without a network."
              : "It opens from your home screen or desktop and works without a network."}
        </p>
        {offer === "open" ? (
          <Button asChild className="h-12">
            {/* Closed a moment later: a link taken off the page is not followed. */}
            <Link
              href={address}
              onClick={() => window.setTimeout(answer)}
              rel="noopener"
              target="_blank"
            >
              <SquareArrowOutUpRightIcon data-icon="inline-start" />
              Open app
            </Link>
          </Button>
        ) : isIOS ? null : (
          <Button
            className="h-12"
            onClick={() => void promptInstall().finally(answer)}
            type="button"
          >
            <DownloadIcon data-icon="inline-start" />
            Install app
          </Button>
        )}
        <Button
          className="h-12"
          onClick={answer}
          type="button"
          variant="outline"
        >
          Continue here
        </Button>
      </div>
    </Drawer>
  );
}
