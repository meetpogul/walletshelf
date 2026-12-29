import type { ComponentType, ReactNode } from "react";
import Link from "next/link";
import {
  BellIcon,
  FolderIcon,
  GoalIcon,
  HomeIcon,
  LandmarkIcon,
  LightbulbIcon,
  ListIcon,
  MoreHorizontalIcon,
  PiggyBankIcon,
  PlusIcon,
  SettingsIcon,
  WalletCardsIcon,
} from "lucide-react";

import { PwaInstallPrompt } from "@/components/ui/pwa-install-prompt";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type LoadingShellProps = {
  children: ReactNode;
};

const topNavItems = [
  { label: "Dashboard", icon: HomeIcon },
  { label: "Transactions", icon: ListIcon },
  { label: "Accounts", icon: WalletCardsIcon },
  { label: "Budgets", icon: PiggyBankIcon },
  { label: "Planning", icon: GoalIcon },
  { label: "Finance", icon: LandmarkIcon },
  { label: "Insights", icon: LightbulbIcon },
  { label: "Categories", icon: FolderIcon },
  { label: "Settings", icon: SettingsIcon },
];

const bottomNavItems = [
  { label: "Dashboard", icon: HomeIcon },
  { label: "Transactions", icon: ListIcon },
  { label: "Budgets", icon: PiggyBankIcon },
  { label: "More", icon: MoreHorizontalIcon },
];

export function LoadingShell({ children }: LoadingShellProps) {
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
                  <span className="text-sm font-semibold">WalletShelf</span>
                  <span className="text-muted-foreground text-xs">
                    Personal tracking
                  </span>
                </div>
              </Link>
              <Skeleton className="hidden h-6 w-24 rounded-full sm:block" />
            </div>
            <div className="flex items-center gap-2">
              <PwaInstallPrompt variant="header" />
              <div className="text-muted-foreground flex size-9 items-center justify-center">
                <BellIcon className="size-4" />
              </div>
              <Skeleton className="hidden h-9 w-20 sm:block" />
              <div className="text-muted-foreground hidden size-9 items-center justify-center rounded-md md:flex">
                <SettingsIcon className="size-4" />
              </div>
              <Skeleton className="hidden size-9 md:block" />
            </div>
          </div>
          <StaticTopNav />
        </header>
        {children}
      </div>
      <StaticBottomNav />
    </main>
  );
}

function StaticTopNav() {
  return (
    <nav
      aria-hidden="true"
      className="hidden gap-1 overflow-x-auto scrollbar-none md:flex"
    >
      {topNavItems.map((item, index) => {
        const Icon = item.icon;

        return (
          <div
            className={cn(
              "text-muted-foreground inline-flex h-9 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-semibold",
              index === 0 && "bg-secondary text-foreground",
            )}
            key={item.label}
          >
            <Icon className="size-4" />
            <span className="truncate leading-none">{item.label}</span>
          </div>
        );
      })}
    </nav>
  );
}

function StaticBottomNav() {
  return (
    <nav
      aria-hidden="true"
      className="border-border/80 bg-background/95 supports-[backdrop-filter]:bg-background/85 fixed inset-x-0 bottom-0 z-[50] grid h-[calc(env(safe-area-inset-bottom)+4.5rem)] grid-cols-5 items-center gap-0.5 border-t px-1 pb-[calc(env(safe-area-inset-bottom)+0.2rem)] pt-1.5 shadow-[0_-8px_30px_rgba(0,0,0,0.06)] backdrop-blur md:hidden"
    >
      <StaticBottomItem
        icon={bottomNavItems[0].icon}
        label={bottomNavItems[0].label}
        tone="active"
      />
      <StaticBottomItem
        icon={bottomNavItems[1].icon}
        label={bottomNavItems[1].label}
      />
      <div className="bg-gradient-to-tr from-teal-600 to-emerald-500 text-white mx-auto flex size-14 -translate-y-5 items-center justify-center rounded-full border-4 border-background shadow-[0_8px_20px_rgba(13,148,136,0.35)]">
        <PlusIcon className="size-6 stroke-[2.5]" />
      </div>
      <StaticBottomItem
        icon={bottomNavItems[2].icon}
        label={bottomNavItems[2].label}
      />
      <StaticBottomItem
        icon={bottomNavItems[3].icon}
        label={bottomNavItems[3].label}
      />
    </nav>
  );
}

function StaticBottomItem({
  icon: Icon,
  label,
  tone,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  tone?: "active";
}) {
  return (
    <div
      className={cn(
        "text-muted-foreground flex min-h-12 w-full flex-col items-center justify-center rounded-lg px-1",
        tone === "active" && "font-bold text-teal-700",
      )}
    >
      <div
        className={cn(
          "flex items-center justify-center rounded-full px-4 py-1",
          tone === "active"
            ? "bg-teal-50 text-teal-700 dark:bg-teal-950/40"
            : "text-muted-foreground",
        )}
      >
        <Icon className="size-5" />
      </div>
      <span className="mt-1 truncate text-[10px] font-medium leading-none tracking-tight sm:text-[11px]">
        {label}
      </span>
    </div>
  );
}
