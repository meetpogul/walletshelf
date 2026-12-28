import { CheckIcon, CloudCheckIcon, WifiOffIcon } from "lucide-react";

import { LandingActions } from "@/features/landing/components/landing-actions";
import { PROMISES } from "@/features/landing/components/landing-content";
import {
  LandingFooter,
  LandingHeader,
} from "@/features/landing/components/landing-frame";
import { LandingPreview } from "@/features/landing/components/landing-preview";
import {
  Features,
  HowItWorks,
  Offline,
  Questions,
  StartNow,
} from "@/features/landing/components/landing-sections";
import { OpenWhenInstalled } from "@/features/landing/components/open-when-installed";

export function LandingPage() {
  return (
    <div className="landing bg-background text-foreground min-h-svh overflow-x-clip">
      <OpenWhenInstalled />
      <LandingHeader />
      <main className="flex flex-col gap-20 pb-20 md:gap-28">
        <section className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            <div className="landing-drift bg-primary/15 absolute -top-24 -left-24 size-96 rounded-full blur-3xl" />
            <div className="landing-drift bg-primary/10 absolute top-40 -right-24 size-96 rounded-full blur-3xl" />
          </div>
          <div className="relative mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-10 px-4 pt-10 sm:px-6 md:pt-16 lg:grid-cols-2 lg:items-center">
            <div className="flex flex-col gap-6">
              <p className="landing-rise bg-primary/10 text-primary flex w-fit items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold">
                <WifiOffIcon aria-hidden="true" className="size-4" />
                Works even without a network
              </p>
              <h1 className="landing-rise text-4xl font-bold tracking-tight text-balance [--delay:80ms] md:text-6xl">
                Know where your money <span className="text-primary">goes</span>
              </h1>
              <p className="landing-rise text-muted-foreground max-w-lg text-lg text-pretty [--delay:160ms]">
                Record what you earn and spend in a few taps. Accounts, budgets,
                loans and subscriptions stay together in one calm place.
              </p>
              <div className="landing-rise [--delay:240ms]">
                <LandingActions />
              </div>
              <ul className="landing-rise text-muted-foreground flex flex-col gap-2 text-sm [--delay:320ms]">
                {PROMISES.map((promise) => (
                  <li className="flex items-center gap-2" key={promise}>
                    <CheckIcon
                      aria-hidden="true"
                      className="text-primary size-4 shrink-0"
                    />
                    {promise}
                  </li>
                ))}
              </ul>
            </div>
            <div className="landing-rise relative mx-auto w-full max-w-md [--delay:200ms]">
              <LandingPreview />
              <p
                aria-hidden="true"
                className="landing-float border-border bg-card absolute -top-4 -right-2 hidden items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium shadow-lg sm:flex"
              >
                <CloudCheckIcon className="text-primary size-4" />
                All changes synced
              </p>
              <p
                aria-hidden="true"
                className="landing-float border-border bg-card absolute -bottom-4 -left-2 hidden items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium shadow-lg [--delay:-3s] sm:flex"
              >
                <WifiOffIcon className="text-muted-foreground size-4" />
                Saved on this device
              </p>
            </div>
          </div>
        </section>
        <HowItWorks />
        <Features />
        <Offline />
        <Questions />
        <StartNow />
      </main>
      <LandingFooter />
    </div>
  );
}
