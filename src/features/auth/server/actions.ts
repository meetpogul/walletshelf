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
      return actionError(error.message);
    }

    if (!data.session) {
      return {
        ok: true,
        message: "Account created. Check your email to confirm your sign in.",
      };
    }

    await rememberDeviceUser(data.session.user.id);
  } else {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return actionError(error.message);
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

export async function signInWithGoogleAction() {
  const supabase = await createClient();
  const siteUrl = getSiteUrl();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${siteUrl}/auth/callback`,
      queryParams: { prompt: "select_account" },
    },
  });

  if (error || !data.url) {
    return actionError("Google sign in failed. Please try again.");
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

function getSiteUrl() {
  const value = configuredSiteUrl();

  if (!value) {
    throw new Error("NEXT_PUBLIC_SITE_URL is required for social sign-in.");
  }

  return value;
}
