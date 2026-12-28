import { AuthShell } from "@/features/auth/components/auth-shell";
import { NewPasswordForm } from "@/features/auth/components/password-forms";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Choose a new password",
  // The address holds a secret: keep it out of search and referrers.
  referrer: "no-referrer",
  robots: { index: false },
};

export default async function UpdatePasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; token_hash?: string }>;
}) {
  const { code, token_hash: tokenHash } = await searchParams;

  return (
    <AuthShell title="Choose a new password">
      <NewPasswordForm code={code} tokenHash={tokenHash} />
    </AuthShell>
  );
}
