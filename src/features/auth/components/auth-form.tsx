"use client";

import { startTransition, useActionState, useState } from "react";
import { ArrowRightIcon, LoaderCircleIcon } from "lucide-react";
import Link from "next/link";

import {
  signInOrSignUpAction,
  signInWithGoogleAction,
} from "@/features/auth/server/actions";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { emptyActionState } from "@/lib/actions/state";
import { cn } from "@/lib/utils";
import { MIN_PASSWORD_LENGTH } from "@/features/auth/domain/constants";
import {
  AlreadySignedIn,
  useSignedInElsewhere,
} from "@/features/auth/components/already-signed-in";
import { AuthMessage } from "@/features/auth/components/auth-message";
import { PwaInstallPrompt } from "@/components/ui/pwa-install-prompt";

import type { ActionState } from "@/lib/actions/state";

interface AuthFormProps {
  action: (payload: FormData) => void;
  pending: boolean;
  state: ActionState;
}

function GoogleIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" width="1em" height="1em" {...props}>
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
        fill="#EA4335"
      />
    </svg>
  );
}

export function AuthForm({ action, pending, state }: AuthFormProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    // Outside a transition `pending` never turns on, and the button stays live.
    startTransition(() => action(formData));
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <input name="intent" type="hidden" value={mode} />
      <div
        aria-label="Authentication mode"
        className="bg-muted flex rounded-lg border p-1"
        role="group"
      >
        {(["signin", "signup"] as const).map((item) => (
          <button
            aria-pressed={mode === item}
            className={cn(
              "focus-visible:ring-ring/50 h-9 flex-1 rounded-md border text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] cursor-pointer touch-manipulation relative z-50",
              mode === item
                ? "border-border bg-background text-foreground shadow-sm"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
            key={item}
            onClick={() => setMode(item)}
            type="button"
          >
            {item === "signin" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>
      {mode === "signup" ? (
        <FormField htmlFor="full_name" label="Name">
          <Input
            autoComplete="name"
            id="full_name"
            name="full_name"
            placeholder="John Doe"
          />
        </FormField>
      ) : null}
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
      <FormField htmlFor="password" label="Password">
        <PasswordInput
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          id="password"
          minLength={MIN_PASSWORD_LENGTH}
          name="password"
          placeholder="At least 6 characters"
          required
        />
      </FormField>
      {mode === "signin" ? (
        <Link
          className="text-primary -mt-3 flex min-h-9 items-center self-end text-sm font-medium"
          href="/auth/forgot-password"
        >
          Forgot password?
        </Link>
      ) : null}
      <AuthMessage state={state} />
      <Button aria-busy={pending} className="h-11" disabled={pending}>
        {pending ? (
          <>
            <LoaderCircleIcon
              className="animate-spin"
              data-icon="inline-start"
            />
            {mode === "signin" ? "Signing in..." : "Creating account..."}
          </>
        ) : (
          <>
            {mode === "signin" ? "Sign in" : "Create account"}
            <ArrowRightIcon data-icon="inline-end" />
          </>
        )}
      </Button>
    </form>
  );
}

export function AuthFormContainer() {
  const [state, formAction, isPending] = useActionState(
    signInOrSignUpAction,
    emptyActionState,
  );

  const [google, googleAction, isLeaving] = useActionState(
    signInWithGoogleAction,
    emptyActionState,
  );

  const signedInAs = useSignedInElsewhere();
  if (signedInAs) return <AlreadySignedIn email={signedInAs} />;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <form action={googleAction}>
          <Button
            type="submit"
            variant="outline"
            className="w-full h-11 gap-3 relative z-50 cursor-pointer touch-manipulation"
            disabled={isLeaving}
          >
            {isLeaving ? (
              <LoaderCircleIcon className="size-5 animate-spin" />
            ) : (
              <GoogleIcon className="size-5" />
            )}
            Continue with Google
          </Button>
        </form>
        {google.message ? (
          <p className="text-destructive text-sm" role="alert">
            {google.message}
          </p>
        ) : null}
      </div>

      <div className="relative flex py-1 items-center">
        <div className="flex-grow border-t border-border"></div>
        <span className="flex-shrink mx-4 text-muted-foreground text-xs uppercase tracking-wider">
          or continue with email
        </span>
        <div className="flex-grow border-t border-border"></div>
      </div>

      <AuthForm action={formAction} pending={isPending} state={state} />
      <PwaInstallPrompt variant="banner" />
    </div>
  );
}
