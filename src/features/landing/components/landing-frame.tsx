import { WalletCardsIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { SECTIONS } from "@/features/landing/components/landing-content";
import { APP_ROUTES } from "@/shared/constants/routes";

function Brand() {
  return (
    <span className="flex items-center gap-3">
      <span className="bg-primary text-primary-foreground flex size-10 items-center justify-center rounded-xl">
        <WalletCardsIcon />
      </span>
      <span className="font-semibold">Expense Manager</span>
    </span>
  );
}

export function LandingHeader() {
  return (
    <header className="border-border/60 bg-background/85 sticky top-0 z-30 border-b backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Brand />
        <nav aria-label="Page sections" className="hidden gap-1 md:flex">
          {SECTIONS.map((section) => (
            <a
              className="text-muted-foreground hover:text-foreground flex min-h-11 items-center px-3 text-sm font-medium"
              href={`#${section.id}`}
              key={section.id}
            >
              {section.label}
            </a>
          ))}
        </nav>
        <Button asChild className="h-11" variant="ghost">
          <Link href={APP_ROUTES.login}>Sign in</Link>
        </Button>
      </div>
    </header>
  );
}

export function LandingFooter() {
  return (
    <footer className="border-border bg-muted/30 border-t">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div className="flex flex-col gap-3">
          <Brand />
          <p className="text-muted-foreground max-w-xs text-sm">
            A simple way to keep track of your money, online or off.
          </p>
        </div>
        <nav aria-label="Product" className="flex flex-col text-sm">
          <p className="mb-1 font-semibold">Product</p>
          {SECTIONS.map((section) => (
            <a
              className="text-muted-foreground hover:text-foreground flex min-h-9 items-center"
              href={`#${section.id}`}
              key={section.id}
            >
              {section.label}
            </a>
          ))}
        </nav>
        <nav aria-label="Account" className="flex flex-col text-sm">
          <p className="mb-1 font-semibold">Account</p>
          <Link
            className="text-muted-foreground hover:text-foreground flex min-h-9 items-center"
            href={APP_ROUTES.login}
          >
            Sign in or create one
          </Link>
          <Link
            className="text-muted-foreground hover:text-foreground flex min-h-9 items-center"
            href={APP_ROUTES.dashboard}
          >
            Go to dashboard
          </Link>
        </nav>
      </div>
      <p className="border-border text-muted-foreground border-t px-4 py-5 text-center text-xs">
        © {new Date().getFullYear()} Expense Manager. All rights reserved.
        <span className="mt-1 flex justify-center gap-4">
          <Link className="hover:text-foreground py-2" href="/privacy">
            Privacy
          </Link>
          <Link className="hover:text-foreground py-2" href="/terms">
            Terms
          </Link>
        </span>
      </p>
    </footer>
  );
}
