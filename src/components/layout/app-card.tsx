"use client";

import { Trash2Icon } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Drawer } from "@/components/ui/drawer";
import { PwaInstallPrompt } from "@/components/ui/pwa-install-prompt";
import { isInApp, useInstalledApp } from "@/lib/pwa/use-installed-app";

const never = () => () => {};

function uninstallSteps() {
  const agent = window.navigator.userAgent;
  if (/android/i.test(agent)) {
    return "Press and hold the WalletShelf icon on your home screen, then tap Uninstall.";
  }
  if (/iphone|ipad|ipod/i.test(agent)) {
    return "Press and hold the WalletShelf icon on your home screen, then choose to remove it.";
  }
  return "Open the menu at the top of this window and choose Uninstall. In Edge it is under App settings.";
}

/** Install the app, open it, or remove it, whichever fits where this is shown. */
export function AppCard() {
  const installed = useInstalledApp();
  const [showSteps, setShowSteps] = useState(false);
  // All of this is read from the browser, so the server renders nothing.
  const onClient = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  if (!onClient) return null;
  const inApp = isInApp();

  return (
    <Card className="shadow-sm shadow-black/5">
      <CardHeader>
        <CardTitle className="text-base">App</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-muted-foreground text-sm">
          {inApp
            ? "You are using the installed app."
            : installed
              ? "WalletShelf is installed on this device."
              : "Install it to open from your home screen or desktop and use it without a network."}
        </p>
        {inApp ? (
          <Button
            className="h-12 px-6 text-base sm:self-start"
            onClick={() => setShowSteps(true)}
            type="button"
            variant="outline"
          >
            <Trash2Icon data-icon="inline-start" />
            Uninstall app
          </Button>
        ) : (
          <PwaInstallPrompt variant="button" />
        )}
      </CardContent>
      <Drawer
        onClose={() => setShowSteps(false)}
        open={showSteps}
        title="Uninstall WalletShelf"
      >
        <div className="flex flex-col gap-3 pt-2">
          <p className="text-muted-foreground text-sm">
            A website cannot remove an installed app, so this one is done by
            you.
          </p>
          <p className="bg-muted/30 border-border/50 rounded-xl border p-4 text-sm">
            {showSteps ? uninstallSteps() : null}
          </p>
          <Button onClick={() => setShowSteps(false)} type="button">
            Got it
          </Button>
        </div>
      </Drawer>
    </Card>
  );
}
