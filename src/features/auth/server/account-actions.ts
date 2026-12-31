"use server";

import { cookies } from "next/headers";

import { actionError } from "@/lib/actions/state";
import { DEVICE_USER_COOKIE } from "@/platform/supabase/device-user";
import { createClient } from "@/platform/supabase/server";

import { DELETE_CONFIRMATION, RESET_CONFIRMATION } from "../domain/constants";

import type { ActionState } from "@/lib/actions/state";

export async function resetDataAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (formData.get("confirm") !== RESET_CONFIRMATION) {
    return actionError(`Type ${RESET_CONFIRMATION} to confirm.`);
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("reset_my_data");
  if (error) {
    console.error("Could not reset an account:", error.message);
    return actionError("Your records couldn't be reset. Try again later.");
  }

  return { ok: true, fieldErrors: {}, message: "Your records were reset." };
}

export async function deleteAccountAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  if (formData.get("confirm") !== DELETE_CONFIRMATION) {
    return actionError(`Type ${DELETE_CONFIRMATION} to confirm.`);
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_my_account");
  if (error) {
    console.error("Could not delete an account:", error.message);
    return actionError("Your account couldn't be deleted. Try again later.");
  }

  // The account is gone; this only removes the session kept in the browser.
  await supabase.auth.signOut({ scope: "local" });
  (await cookies()).delete(DEVICE_USER_COOKIE);

  return { ok: true, fieldErrors: {}, message: "Your account was deleted." };
}
