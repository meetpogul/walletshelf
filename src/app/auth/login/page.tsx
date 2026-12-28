import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Login",
  description: "Sign in to WalletShelf to track your finances securely.",
};

import { redirect } from "next/navigation";

import { AuthFormContainer } from "@/features/auth";
import { AuthMessage } from "@/features/auth/components/auth-message";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { getUser } from "@/features/auth/server/session";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const user = await getUser();
  const { error } = await searchParams;

  if (user) {
    redirect("/dashboard");
  }

  return (
    <AuthShell title="Welcome back">
      {/* Fixed messages only: the address bar is anyone's to write. */}
      {error ? (
        <div className="mb-4">
          <AuthMessage
            state={
              error === "other-browser"
                ? {
                    ok: true,
                    message:
                      "If you were confirming your email, that is done. Sign in below to continue.",
                  }
                : {
                    ok: false,
                    message: "Sign-in did not finish. Please try again.",
                  }
            }
          />
        </div>
      ) : null}
      <AuthFormContainer />
    </AuthShell>
  );
}
