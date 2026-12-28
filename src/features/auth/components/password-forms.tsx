"use client";

import Link from "next/link";
import { startTransition, useActionState } from "react";

import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { NeedsInternet } from "@/components/ui/needs-internet";
import { PasswordInput } from "@/components/ui/password-input";
import { emptyActionState } from "@/lib/actions/state";
import { useOnline } from "@/lib/ui/use-online";

import { MIN_PASSWORD_LENGTH } from "../domain/constants";
import {
  requestPasswordResetAction,
  updatePasswordAction,
} from "../server/password-actions";
import { AuthMessage } from "./auth-message";

// Submitting this way keeps what was typed when the server says no.
function submitTo(action: (formData: FormData) => void) {
  return (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  };
}

const backToSignIn = (
  <Link
    className="text-primary mx-auto flex min-h-9 items-center text-sm font-medium"
    href="/auth/login"
  >
    Back to sign in
  </Link>
);

export function ForgotPasswordForm() {
  const online = useOnline();
  const [state, action, pending] = useActionState(
    requestPasswordResetAction,
    emptyActionState,
  );

  if (!online) return <NeedsInternet reason="feature" />;

  return (
    <form className="flex flex-col gap-5" onSubmit={submitTo(action)}>
      <p className="text-muted-foreground text-sm">
        Enter the email you signed up with and we will send a link to choose a
        new password.
      </p>
      <FormField htmlFor="email" label="Email">
        <Input
          autoComplete="email"
          id="email"
          name="email"
          placeholder="you@example.com"
          required
          type="email"
        />
      </FormField>
      <AuthMessage state={state} />
      <Button className="h-11" disabled={pending}>
        {pending ? "Sending..." : "Send reset link"}
      </Button>
      {backToSignIn}
    </form>
  );
}

export function NewPasswordForm({
  code,
  tokenHash,
}: {
  code?: string;
  tokenHash?: string;
}) {
  const online = useOnline();
  const [state, action, pending] = useActionState(
    updatePasswordAction,
    emptyActionState,
  );

  if (!online) return <NeedsInternet reason="feature" />;

  if (!code && !tokenHash) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-muted-foreground text-sm">
          Open this page from the link in your reset email.
        </p>
        <Button asChild className="h-11">
          <Link href="/auth/forgot-password">Send me a new link</Link>
        </Button>
        {backToSignIn}
      </div>
    );
  }

  return (
    <form className="flex flex-col gap-5" onSubmit={submitTo(action)}>
      <input name="token_hash" type="hidden" value={tokenHash ?? ""} />
      <input name="code" type="hidden" value={code ?? ""} />
      {(["password", "confirm"] as const).map((name) => (
        <FormField
          htmlFor={name}
          key={name}
          label={name === "password" ? "New password" : "Repeat new password"}
        >
          <PasswordInput
            autoComplete="new-password"
            id={name}
            minLength={MIN_PASSWORD_LENGTH}
            name={name}
            required
          />
        </FormField>
      ))}
      <AuthMessage state={state} />
      <Button className="h-11" disabled={pending}>
        {pending ? "Saving..." : "Save new password"}
      </Button>
      {state.fieldErrors?.link ? (
        <Link
          className="text-primary mx-auto flex min-h-9 items-center text-sm font-medium"
          href="/auth/forgot-password"
        >
          Send me a new link
        </Link>
      ) : null}
    </form>
  );
}
