"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { readDeviceUserId } from "@/platform/supabase/device-user";

import { signOutFromDevice } from "../hooks/sign-out-from-device";

/**
 * The account signed in since this sign-in page was opened, in another tab.
 * The cookie only says to ask: it can outlive the sign-in it named.
 */
export function useSignedInElsewhere() {
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    const check = async () => {
      if (document.visibilityState === "hidden") return;
      if (!readDeviceUserId()) return setEmail(null);

      const response = await fetch("/api/auth/user", {
        cache: "no-store",
      }).catch(() => null);
      const user = response?.ok ? await response.json() : null;
      setEmail(user?.email ?? null);
    };

    void check();
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);

    return () => {
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  return email;
}

export function AlreadySignedIn({ email }: { email: string }) {
  return (
    <div className="flex flex-col gap-3" role="status">
      <p className="text-sm">
        You&apos;re already signed in as{" "}
        <strong className="break-all">{email}</strong>.
      </p>
      <Button
        className="h-11"
        onClick={() => window.location.replace("/dashboard")}
        type="button"
      >
        Continue to your account
      </Button>
      <Button
        className="h-11"
        onClick={() => void signOutFromDevice()}
        type="button"
        variant="outline"
      >
        Log out to use another email
      </Button>
    </div>
  );
}
