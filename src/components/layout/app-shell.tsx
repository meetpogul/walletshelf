"use client";

import type { ReactNode } from "react";
import {
  LogOutIcon,
  PlusIcon,
  SettingsIcon,
  WalletCardsIcon,
} from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { signOutFromDevice } from "@/features/auth/hooks/sign-out-from-device";
import { useAppUiState } from "@/lib/ui/use-app-ui-state";

import { AppNav } from "./app-nav";
import { AppDrawers } from "./app-drawers";
import { PwaInstallPrompt } from "@/components/ui/pwa-install-prompt";
import { ConnectivityBar } from "./connectivity-bar";
import { SyncStatus } from "./sync-status";
import { UpdateNotice } from "./update-notice";
import { NotificationBell } from "@/features/scheduler/components/notification-bell";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const { setTransactionDrawerOpen } = useAppUiState();

  return (
    <main className="bg-background text-foreground min-h-svh pb-[calc(env(safe-area-inset-bottom)+8rem)] md:pb-0">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-4 pt-3 sm:px-6 md:gap-8 md:px-8 md:py-6">
        <header className="border-border/80 bg-background/95 supports-[backdrop-filter]:bg-background/80 sticky top-0 z-20 -mx-4 flex flex-col gap-3 border-b px-4 py-2.5 backdrop-blur sm:-mx-6 sm:px-6 md:-mx-8 md:gap-4 md:px-8 md:py-3">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link className="flex items-center gap-3" href="/dashboard">
                <div className="bg-primary text-primary-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
                  <WalletCardsIcon />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold">Expense Manager</span>
                  <span className="text-muted-foreground text-xs">
                    Personal tracking
                  </span>
                </div>
              </Link>
              <SyncStatus />
            </div>
            <div className="flex items-center gap-2">
              <NotificationBell />
              <Button
                className="hidden sm:inline-flex"
                onClick={() => setTransactionDrawerOpen(true)}
                size="sm"
                type="button"
              >
                <PlusIcon data-icon="inline-start" />
                Add
              </Button>
              <Button
                asChild
                aria-label="Settings"
                size="icon"
                variant="ghost"
                className="hidden md:inline-flex"
              >
                <Link href="/settings">
                  <SettingsIcon />
                </Link>
              </Button>
              <div className="hidden md:inline-flex">
                <PwaInstallPrompt variant="header" />
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await signOutFromDevice();
                }}
                className="hidden md:block"
              >
                <Button
                  aria-label="Sign out"
                  size="icon"
                  type="submit"
                  variant="ghost"
                >
                  <LogOutIcon />
                </Button>
              </form>
            </div>
          </div>
          <AppNav variant="top" />
        </header>
        <UpdateNotice />
        {children}
      </div>

      {/* Mobile navigation: outside header to avoid backdrop-filter container bugs */}
      <AppNav variant="bottom" />

      {/* Global Bottom Drawers */}
      <AppDrawers />
      <ConnectivityBar />
    </main>
  );
}
