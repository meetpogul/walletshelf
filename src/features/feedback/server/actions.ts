"use server";

import { actionError } from "@/lib/actions/state";
import { checkRateLimit } from "@/lib/api/rate-limit";
import { createClient } from "@/platform/supabase/server";

import type { ActionState } from "@/lib/actions/state";

export async function sendFeedbackAction(
  _previousState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const message = String(formData.get("message") ?? "").trim();
  if (!message) return actionError("Write a message first.");
  if (message.length > 2000) {
    return actionError("Keep the message under 2,000 characters.");
  }

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return actionError("Sign in again, then retry.");
  if (!checkRateLimit(`feedback:${auth.user.id}`).ok) {
    return actionError("Too many messages. Wait a minute, then try again.");
  }

  const { error } = await supabase.from("feedback").insert({ message });
  if (error) {
    console.error("Could not save feedback:", error.message);
    return actionError("Your message couldn't be sent. Try again later.");
  }

  return { ok: true, fieldErrors: {}, message: "Thank you. Message sent." };
}
