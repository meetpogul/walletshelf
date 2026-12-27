import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Login",
  description: "Sign in to Expense Manager to track your finances securely.",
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

  if (user) {
    redirect("/dashboard");
  }

  return (
    <AuthShell title="Welcome back">
      {/* A fixed message: the address bar is anyone's to write. */}
      {(await searchParams).error ? (
        <AuthMessage
          state={{
            ok: false,
            message: "Sign-in did not finish. Please try again.",
          }}
        />
      ) : null}
      <AuthFormContainer />
    </AuthShell>
  );
}
