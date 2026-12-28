"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LandmarkIcon,
  FolderIcon,
  GoalIcon,
  HomeIcon,
  LightbulbIcon,
  ListIcon,
  PiggyBankIcon,
  WalletCardsIcon,
  PlusIcon,
  MoreHorizontalIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useAppUiState } from "@/lib/ui/use-app-ui-state";
import { usePrefetchRoute } from "@/lib/query/use-route-prefetch";
import { useViewTransitionRouter } from "@/lib/transitions/use-view-transition";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: HomeIcon },
  { href: "/transactions", label: "Transactions", icon: ListIcon },
  { href: "/accounts", label: "Accounts", icon: WalletCardsIcon },
  { href: "/budgets", label: "Budgets", icon: PiggyBankIcon },
  { href: "/planning", label: "Planning", icon: GoalIcon },
  { href: "/advanced-finance", label: "Finance", icon: LandmarkIcon },
  { href: "/insights", label: "Insights", icon: LightbulbIcon },
  { href: "/categories", label: "Categories", icon: FolderIcon },
];

// What the round button adds on each page.
const ADD_LABELS: Record<string, string> = {
  "/accounts": "Add account",
  "/advanced-finance": "Add finance item",
  "/budgets": "Add budget",
  "/categories": "Add category",
  "/planning": "Add plan",
};

export function AppNav({ variant }: { variant?: "top" | "bottom" }) {
  const pathname = usePathname();
  const { setActiveModal, setMoreDrawerOpen, setTransactionDrawerOpen } =
    useAppUiState();

  const renderTopNav = () => (
    <nav
      className="hidden grid-cols-8 gap-1 md:grid lg:flex"
      aria-label="Main Desktop Navigation"
    >
      {navItems.map((item) => (
        <NavLink
          item={item}
          key={item.href}
          pathname={pathname}
          variant="top"
        />
      ))}
    </nav>
  );

  const renderBottomNav = () => (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="bottom-nav border-border/80 bg-background/95 supports-[backdrop-filter]:bg-background/85 fixed inset-x-0 bottom-0 z-[50] grid grid-cols-5 items-center gap-0.5 border-t px-1 pb-[calc(env(safe-area-inset-bottom)+0.2rem)] pt-1.5 shadow-[0_-8px_30px_rgba(0,0,0,0.06)] backdrop-blur md:hidden h-[calc(env(safe-area-inset-bottom)+4.5rem)] touch-none"
    >
      {/* 1. Dashboard */}
      <NavLink
        item={{ href: "/dashboard", label: "Dashboard", icon: HomeIcon }}
        pathname={pathname}
        variant="bottom"
      />

      {/* 2. Transactions */}
      <NavLink
        item={{ href: "/transactions", label: "Transactions", icon: ListIcon }}
        pathname={pathname}
        variant="bottom"
      />

      {/* 3. Central FAB Action Button */}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();

          if (pathname === "/budgets") {
            setActiveModal("budget");
          } else if (pathname === "/accounts") {
            setActiveModal("account");
          } else if (pathname === "/categories") {
            setActiveModal("category");
          } else if (pathname === "/planning") {
            const params = new URLSearchParams(window.location.search);
            const section = params.get("section") || "goals";
            setActiveModal(section);
          } else if (pathname === "/advanced-finance") {
            const params = new URLSearchParams(window.location.search);
            const section = params.get("section") || "loans";
            setActiveModal(section);
          } else {
            setTransactionDrawerOpen(true);
          }
        }}
        aria-label={ADD_LABELS[pathname] ?? "Add Transaction"}
        className="active:scale-95 hover:scale-105 bg-gradient-to-tr from-teal-600 to-emerald-500 text-white rounded-full flex size-14 items-center justify-center -translate-y-5 shadow-[0_8px_20px_rgba(13,148,136,0.35)] transition-all duration-200 border-4 border-background mx-auto outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer touch-manipulation relative z-[100]"
        data-testid="fab-add-transaction"
      >
        <span className="absolute -inset-4 bg-transparent" aria-hidden="true" />
        <PlusIcon className="size-6 stroke-[2.5]" />
      </button>

      {/* 4. Budgets */}
      <NavLink
        item={{ href: "/budgets", label: "Budgets", icon: PiggyBankIcon }}
        pathname={pathname}
        variant="bottom"
      />

      {/* 5. More Menu Drawer */}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setMoreDrawerOpen(true);
        }}
        aria-label="More Features"
        className="text-muted-foreground hover:text-foreground active:scale-95 flex min-h-[3.5rem] w-full flex-col items-center justify-center rounded-lg px-1 outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer touch-manipulation relative z-[100]"
        data-testid="bottom-nav-more"
      >
        <span
          className="absolute inset-0 bg-transparent z-10"
          aria-hidden="true"
        />
        <div className="flex items-center justify-center rounded-full px-4 py-1 transition-all duration-200 text-muted-foreground">
          <MoreHorizontalIcon className="size-5" />
        </div>
        <span className="truncate mt-1 text-[10px] sm:text-[11px] tracking-tight font-medium leading-none">
          More
        </span>
      </button>
    </nav>
  );

  if (variant === "top") return renderTopNav();
  if (variant === "bottom") return renderBottomNav();

  // Render both if variant is not specified (backwards compatibility / testing)
  return (
    <>
      {renderTopNav()}
      {renderBottomNav()}
    </>
  );
}

function NavLink({
  item,
  pathname,
  variant,
}: {
  item: {
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  };
  pathname: string;
  variant: "bottom" | "top";
}) {
  const Icon = item.icon;
  const prefetchRoute = usePrefetchRoute();
  const transitionRouter = useViewTransitionRouter();
  const active = pathname.startsWith(item.href);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    transitionRouter.push(item.href);
  };

  return (
    <Link
      aria-current={active ? "page" : undefined}
      prefetch={true}
      onPointerEnter={() => prefetchRoute(item.href)}
      onClick={handleClick}
      className={cn(
        variant === "top"
          ? "text-muted-foreground hover:text-foreground hover:bg-muted/70 flex h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-md px-1 text-[11px] font-semibold transition-all duration-100 active:scale-98 lg:h-9 lg:shrink-0 lg:flex-row lg:gap-2 lg:px-3 lg:text-sm"
          : "text-muted-foreground hover:text-foreground active:scale-95 flex min-h-12 flex-col items-center justify-center rounded-lg px-1 outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer touch-manipulation relative z-[100]",
        active && variant === "top" && "bg-secondary text-foreground",
        active && variant === "bottom" && "text-teal-700 font-bold",
      )}
      href={item.href}
    >
      {variant === "bottom" ? (
        <div
          className={cn(
            "flex items-center justify-center rounded-full px-4 py-1 transition-all duration-200",
            active
              ? "bg-teal-50 dark:bg-teal-950/40 text-teal-700 scale-105"
              : "text-muted-foreground",
          )}
        >
          <Icon className="size-5" />
        </div>
      ) : (
        <Icon className="size-4" />
      )}
      <span
        className={cn(
          "max-w-full truncate leading-none",
          variant === "bottom"
            ? "mt-1 text-[10px] sm:text-[11px] tracking-tight font-medium"
            : "",
        )}
      >
        {item.label}
      </span>
    </Link>
  );
}
