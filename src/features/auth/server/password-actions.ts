"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { actionError } from "@/lib/actions/state";
import {
  DEVICE_USER_COOKIE,
  DEVICE_USER_COOKIE_OPTIONS,
} from "@/platform/supabase/device-user";
import { createClient } from "@/platform/supabase/server";
import { siteUrl } from "@/shared/constants/site";

import { MIN_PASSWORD_LENGTH } from "../domain/constants";

import type { ActionState } from "@/lib/actions/state";

const EXPIRED =
  "This link has expired or was already used. Request a new one and try again.";

// Errors that only a fresh link can fix, so the page offers one.
function linkError(message: string): ActionState {
  return { ...actionError(message), fieldErrors: { link: message } };
}

export async function requestPasswordResetAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return actionError("Enter your email address.");

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteUrl()}/auth/update-password`,
  });

  if (error?.status === 429) {
    return actionError(
      "Too many requests. Wait a few minutes, then try again.",
    );
  }
  if (error) {
    console.error("Could not send a password reset:", error.message);
    return actionError("We couldn't send the email just now. Try again later.");
  }

  // The same answer whether or not the address has an account.
  return {
    ok: true,
    message:
      "If there is an account for that address, a reset link is on its way. It works once.",
  };
}

// The link's secret is used only now, on submit, so a mail scanner that opens
// the link cannot use it up.
export async function updatePasswordAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const tokenHash = String(formData.get("token_hash") ?? "");
  const code = String(formData.get("code") ?? "");
  const password = String(formData.get("password") ?? "");

  if (password.length < MIN_PASSWORD_LENGTH) {
    return actionError(
      `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`,
    );
  }
  if (password !== formData.get("confirm")) {
    return actionError("The two passwords don't match.");
  }
  if (!tokenHash && !code) return linkError(EXPIRED);

  const supabase = await createClient();
  // `code` is what Supabase's unchanged email sends; it works only in the
  // browser that asked for the reset.
  const proof = tokenHash
    ? await supabase.auth.verifyOtp({ type: "recovery", token_hash: tokenHash })
    : await supabase.auth.exchangeCodeForSession(code);
  const userId = proof.data.user?.id;
  if (proof.error || !userId) return linkError(EXPIRED);

  const { error } = await supabase.auth.updateUser({ password });
  // Typing the current password again is fine: they are signed in with it.
  if (error && error.code !== "same_password") {
    console.error("Could not set the new password:", error.message);
    return linkError(
      "That password couldn't be saved. Request a new link and try a different one.",
    );
  }

  // Whoever knew the old password is signed out everywhere else.
  await supabase.auth.signOut({ scope: "others" });
  (await cookies()).set(DEVICE_USER_COOKIE, userId, DEVICE_USER_COOKIE_OPTIONS);

  redirect("/dashboard");
}
