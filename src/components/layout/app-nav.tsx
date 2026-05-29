"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarClockIcon,
  LandmarkIcon,
  FolderIcon,
  GoalIcon,
  HomeIcon,
  LightbulbIcon,
  ListIcon,
  PiggyBankIcon,
  SettingsIcon,
  WalletCardsIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Dashboard", icon: HomeIcon },
  { href: "/transactions", label: "Transactions", icon: ListIcon },
  { href: "/accounts", label: "Accounts", icon: WalletCardsIcon },
  { href: "/budgets", label: "Budgets", icon: PiggyBankIcon },
  { href: "/planning", label: "Planning", icon: GoalIcon },
  { href: "/advanced-finance", label: "Finance", icon: LandmarkIcon },
  { href: "/insights", label: "Insights", icon: LightbulbIcon },
  { href: "/recurring", label: "Recurring", icon: CalendarClockIcon },
  { href: "/categories", label: "Categories", icon: FolderIcon },
  { href: "/settings", label: "Settings", icon: SettingsIcon },
];

export function AppNav() {
  const pathname = usePathname();

  return (
    <>
      <nav className="hidden gap-1 overflow-visible md:flex" aria-label="Main">
        {navItems.map((item) => (
          <NavLink item={item} key={item.href} pathname={pathname} variant="top" />
        ))}
      </nav>
      <nav
        aria-label="Mobile main"
        className="border-border/80 bg-background/95 supports-[backdrop-filter]:bg-background/85 fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 gap-1 border-t px-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-2 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] backdrop-blur md:hidden"
      >
        {navItems.map((item) => (
          <NavLink
            item={item}
            key={item.href}
            pathname={pathname}
            variant="bottom"
          />
        ))}
      </nav>
    </>
  );
}

function NavLink({
  item,
  pathname,
  variant,
}: {
  item: (typeof navItems)[number];
  pathname: string;
  variant: "bottom" | "top";
}) {
  const Icon = item.icon;
  const active =
    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

  return (
    <Link
      aria-current={active ? "page" : undefined}
      className={cn(
        variant === "top"
          ? "text-muted-foreground hover:text-foreground hover:bg-muted/70 inline-flex h-9 shrink-0 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors"
          : "text-muted-foreground hover:text-foreground flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[0.68rem] font-medium leading-none transition-colors",
        active &&
          (variant === "top"
            ? "bg-secondary text-foreground"
            : "bg-secondary text-foreground"),
      )}
      href={item.href}
    >
      <Icon className={variant === "top" ? undefined : "size-4"} />
      <span className="truncate">{item.label}</span>
    </Link>
  );
}
