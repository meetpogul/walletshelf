"use client";

import { useState } from "react";
import { SquareArrowOutUpRightIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Drawer } from "@/components/ui/drawer";
import { useInstalledApp } from "@/lib/pwa/use-installed-app";

const ANSWERED = "ws-app-asked=1";
const ONE_DAY = 60 * 60 * 24;
// Pages that are read in the browser; everything else is the app.
const NEVER_ASK = new Set(["/", "/privacy", "/terms"]);

const answeredToday = () =>
  typeof document !== "undefined" && document.cookie.includes(ANSWERED);

/**
 * Asked in a browser tab on a device that has the app, and not again for a day.
 * A typed or opened address stays in the browser; only a tap can hand it over.
 */
export function OpenInAppDrawer() {
  const installed = useInstalledApp();
  const pathname = usePathname();
  const [answered, setAnswered] = useState(answeredToday);
  const open = installed && !answered && !NEVER_ASK.has(pathname);

  const answer = () => {
    document.cookie = `${ANSWERED}; path=/; max-age=${ONE_DAY}; samesite=lax`;
    setAnswered(true);
  };

  // A password link carries its token after the path, so that goes along.
  const address = open
    ? `${pathname}${window.location.search}${window.location.hash}`
    : pathname;

  return (
    <Drawer onClose={answer} open={open} title="Open in the app?">
      <div className="flex flex-col gap-3 pt-2">
        <p className="text-muted-foreground text-sm">
          You have WalletShelf installed on this device.
        </p>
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
