"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { appLink } from "@/lib/pwa/app-link";
import { useInstalledApp } from "@/lib/pwa/use-installed-app";
import { readDeviceUserId } from "@/platform/supabase/device-user";
import { APP_ROUTES } from "@/shared/constants/routes";

const never = () => () => {};

// The page is the same for everyone and works offline, so the browser decides.
// The cookie can outlive the sign-in: the dashboard then asks for it again.
function useSignedInHere() {
  return useSyncExternalStore(
    never,
    () => readDeviceUserId() !== null,
    () => false,
  );
}

export function HeaderAccountButton() {
  const signedIn = useSignedInHere();
  const installed = useInstalledApp();

  if (!signedIn) {
    return (
      <Button asChild className="h-11" variant="ghost">
        <Link href={APP_ROUTES.login}>Sign in</Link>
      </Button>
    );
  }

  return (
    <Button asChild className="h-11 px-5">
      {installed ? (
        <a {...appLink(APP_ROUTES.dashboard)}>Open app</a>
      ) : (
        <Link href={APP_ROUTES.dashboard}>Open app</Link>
      )}
    </Button>
  );
}

export function FooterSignInLink({ className }: { className: string }) {
  if (useSignedInHere()) return null;

  return (
    <Link className={className} href={APP_ROUTES.login}>
      Sign in or create one
    </Link>
  );
}
