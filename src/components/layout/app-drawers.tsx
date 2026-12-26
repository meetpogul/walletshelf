"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LandmarkIcon,
  FolderIcon,
  GoalIcon,
  LightbulbIcon,
  SettingsIcon,
  WalletCardsIcon,
  LogOutIcon,
} from "lucide-react";

import { Drawer } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAppUiState } from "@/lib/ui/use-app-ui-state";
import { useAccounts } from "@/features/accounts/hooks/use-accounts";
import { useCategories } from "@/features/categories/hooks/use-categories";
import { useGoals } from "@/features/goals/hooks/use-goals";
import { useProjects } from "@/features/projects/hooks/use-projects";
import { TransactionFormContainer } from "@/features/transactions/components/transaction-form";
import { signOutFromDevice } from "@/features/auth/hooks/sign-out-from-device";
import { PwaInstallPrompt } from "@/components/ui/pwa-install-prompt";

export function AppDrawers() {
  const pathname = usePathname();
  const {
    isTransactionDrawerOpen,
    isMoreDrawerOpen,
    transactionDrawerType,
    setActiveModal,
    setTransactionDrawerOpen,
    setMoreDrawerOpen,
  } = useAppUiState();

  const accounts = useAccounts();
  const categories = useCategories();
  const goals = useGoals();
  const projects = useProjects();

  // Close drawers when navigating
  React.useEffect(() => {
    setTransactionDrawerOpen(false);
    setMoreDrawerOpen(false);
    setActiveModal(null);
  }, [pathname, setActiveModal, setMoreDrawerOpen, setTransactionDrawerOpen]);

  const moreItems = [
    { href: "/accounts", label: "Accounts", icon: WalletCardsIcon },
    { href: "/categories", label: "Categories", icon: FolderIcon },
    { href: "/planning", label: "Planning", icon: GoalIcon },
    { href: "/advanced-finance", label: "Finance", icon: LandmarkIcon },
    { href: "/insights", label: "Insights", icon: LightbulbIcon },
    { href: "/settings", label: "Settings", icon: SettingsIcon },
  ];

  return (
    <>
      {/* Transaction Creator Drawer */}
      <Drawer
        open={isTransactionDrawerOpen}
        onClose={() => setTransactionDrawerOpen(false)}
        title="Add Transaction"
      >
        <div>
          {(accounts.data?.length ?? 0) > 0 ? (
            <TransactionFormContainer
              initialType={transactionDrawerType}
              key={transactionDrawerType}
              accounts={accounts.data ?? []}
              categories={categories.data ?? []}
              onSaved={() => setTransactionDrawerOpen(false)}
              goals={goals.data ?? []}
              projects={projects.data ?? []}
            />
          ) : accounts.isLoading ? (
            <p className="text-muted-foreground py-6 text-center text-sm">
              Loading your accounts…
            </p>
          ) : (
            <div className="text-center py-6">
              <p className="text-muted-foreground text-sm mb-4">
                Please create an account first.
              </p>
              <Button asChild size="sm">
                <Link href="/accounts">Add Account</Link>
              </Button>
            </div>
          )}
        </div>
      </Drawer>

      {/* More Options Menu Drawer */}
      <Drawer
        open={isMoreDrawerOpen}
        onClose={() => setMoreDrawerOpen(false)}
        title="More Features"
      >
        <div className="flex flex-col gap-6 pt-2">
          <nav className="grid grid-cols-3 gap-3" aria-label="More navigation">
            {moreItems.map((item) => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "active:scale-95 hover:bg-muted flex flex-col items-center justify-center gap-2 rounded-2xl border p-4 text-center transition-all duration-100",
                    active
                      ? "bg-secondary text-foreground border-secondary"
                      : "bg-background text-muted-foreground hover:text-foreground border-border",
                  )}
                >
                  <Icon className="size-5 text-teal-700" />
                  <span className="text-[0.72rem] font-semibold leading-tight">
                    {item.label}
                  </span>
                </Link>
              );
            })}
            <PwaInstallPrompt variant="grid" />
          </nav>

          <div className="border-t pt-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await signOutFromDevice();
              }}
              className="w-full"
            >
              <Button
                variant="destructive"
                type="submit"
                className="active:scale-98 w-full h-11 justify-center gap-2 rounded-xl text-sm font-semibold transition-transform"
              >
                <LogOutIcon className="size-4" />
                Sign Out
              </Button>
            </form>
          </div>
        </div>
      </Drawer>
    </>
  );
}
