import { AuthShell } from "@/features/auth/components/auth-shell";
import { ForgotPasswordForm } from "@/features/auth/components/password-forms";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Get a link by email to choose a new password.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="Forgot password">
      <ForgotPasswordForm />
    </AuthShell>
  );
}
