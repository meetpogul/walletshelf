"use client";

import { startTransition, useActionState, useState } from "react";
import { KeyRoundIcon, LoaderCircleIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField } from "@/components/ui/form-field";
import { NeedsInternet } from "@/components/ui/needs-internet";
import { PasswordInput } from "@/components/ui/password-input";
import { emptyActionState } from "@/lib/actions/state";
import { useOnline } from "@/lib/ui/use-online";

import { MIN_PASSWORD_LENGTH } from "../domain/constants";
import { changePasswordAction } from "../server/password-actions";
import { AuthMessage } from "./auth-message";

/** `hasPassword` is unknown until the account has been read. */
export function PasswordCard({ hasPassword }: { hasPassword?: boolean }) {
  const online = useOnline();
  const [open, setOpen] = useState(false);

  return (
    <Card className="shadow-sm shadow-black/5">
      <CardHeader>
        <CardTitle className="text-base">Password</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {!online ? (
          <NeedsInternet inline reason="feature" />
        ) : open && hasPassword !== undefined ? (
          <PasswordForm hasPassword={hasPassword} />
        ) : (
          <>
            <p className="text-muted-foreground text-sm">
              Sign in with your email and a password, even if you joined with
              Google.
            </p>
            <Button
              className="justify-start"
              disabled={hasPassword === undefined}
              onClick={() => setOpen(true)}
              type="button"
              variant="outline"
            >
              <KeyRoundIcon data-icon="inline-start" />
              Set or change password
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [state, action, pending] = useActionState(
    changePasswordAction,
    emptyActionState,
  );
  const fields = [
    ...(hasPassword
      ? [["current", "Current password", "current-password"]]
      : []),
    ["password", "New password", "new-password"],
    ["confirm", "Repeat new password", "new-password"],
  ];

  // Sent this way, what was typed stays when the server says no.
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  };

  return (
    <form
      className="flex flex-col gap-4"
      // A saved password leaves nothing worth keeping in the boxes.
      key={state.ok ? "saved" : "editing"}
      onSubmit={submit}
    >
      {fields.map(([name, label, autoComplete]) => (
        <FormField htmlFor={name} key={name} label={label}>
          <PasswordInput
            autoComplete={autoComplete}
            id={name}
            minLength={name === "current" ? undefined : MIN_PASSWORD_LENGTH}
            name={name}
            required
          />
        </FormField>
      ))}
      <AuthMessage state={state} />
      <Button aria-busy={pending} className="h-11" disabled={pending}>
        {pending ? (
          <LoaderCircleIcon className="animate-spin" data-icon="inline-start" />
        ) : null}
        {pending ? "Saving..." : "Save password"}
      </Button>
    </form>
  );
}
