"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { actionError } from "@/lib/actions/state";
import {
  DEVICE_USER_COOKIE,
  DEVICE_USER_COOKIE_OPTIONS,
} from "@/platform/supabase/device-user";
import { createClient } from "@/platform/supabase/server";

import type { ActionState } from "@/lib/actions/state";
import {
  isGoogleSignInAvailable,
  isUnreachable,
} from "@/platform/supabase/reachability";
import { SERVER_UNREACHABLE_MESSAGE } from "@/shared/application/outage";

const GOOGLE_UNAVAILABLE =
  "Google sign-in isn't available right now. Use your email and password.";

export async function signInOrSignUpAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const supabase = await createClient();
  const intent = formData.get("intent");
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();

  if (!email || !password) {
    return actionError("Enter your email and password.");
  }

  if (intent === "signup") {
    // A page opened before another tab signed in: the new account would be made,
    // and the screen would then show the one already signed in.
    const current = (await supabase.auth.getUser()).data.user;
    if (current) {
      return actionError(
        `You're already signed in as ${current.email}. Log out to create another account.`,
      );
    }

    const siteUrl = configuredSiteUrl();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: fullName ? { full_name: fullName } : undefined,
        // Where the confirmation link lands, if the project asks for one.
        emailRedirectTo: siteUrl ? `${siteUrl}/auth/callback` : undefined,
      },
    });

    if (error) {
      return signInError(error);
    }

    // Supabase answers the same way for an address that already has an account,
    // and sends it nothing, so the message has to be true for both.
    if (!data.session) {
      return {
        ok: true,
        message:
          "If this email is new, check your email to confirm it. Already have an account? Sign in, or use Forgot password.",
      };
    }

    await rememberDeviceUser(data.session.user.id);
  } else {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return signInError(error);
    }

    await rememberDeviceUser(data.user.id);
  }

  redirect("/dashboard");
}

// The caller clears the device and then loads the login page.
export async function signOutAction() {
  const supabase = await createClient();
  // This device only: the other phone stays signed in, with its queue.
  await supabase.auth.signOut({ scope: "local" });
  (await cookies()).delete(DEVICE_USER_COOKIE);
}

export async function signInWithGoogleAction(): Promise<ActionState> {
  const siteUrl = configuredSiteUrl();
  if (!siteUrl || !(await isGoogleSignInAvailable())) {
    return actionError(GOOGLE_UNAVAILABLE);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${siteUrl}/auth/callback`,
      queryParams: { prompt: "select_account" },
    },
  });

  if (error || !data.url) {
    return actionError(GOOGLE_UNAVAILABLE);
  }

  redirect(data.url);
}

async function rememberDeviceUser(userId: string) {
  (await cookies()).set(DEVICE_USER_COOKIE, userId, DEVICE_USER_COOKIE_OPTIONS);
}

function configuredSiteUrl() {
  const value =
    process.env.NEXT_PUBLIC_SITE_URL ?? process.env.NEXT_PUBLIC_APP_URL;

  return value?.replace(/\/+$/, "");
}

function signInError(error: { message: string; status?: number }) {
  return actionError(
    isUnreachable(error) ? SERVER_UNREACHABLE_MESSAGE : error.message,
  );
}
