import type { createClient } from "@/platform/supabase/server";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export async function confirmScheduledEventRpc(
  supabase: SupabaseClient,
  input: {
    actualAmount: number | null;
    applyPenalty: boolean;
    eventId: string;
    note: string | null;
    postedDate: string;
    /** The owner, when the daily job posts with no one signed in. */
    userId?: string;
  },
) {
  const { data, error } = await supabase.rpc(
    input.applyPenalty
      ? "confirm_loan_scheduled_event_with_penalty"
      : "confirm_scheduled_event",
    {
      p_actual_amount: input.actualAmount,
      ...(input.applyPenalty ? { p_apply_penalty: true } : {}),
      p_event_id: input.eventId,
      p_note: input.note,
      p_posted_date: input.postedDate,
      p_user_id: input.userId ?? null,
    },
  );

  if (error) {
    throw new Error(error.message);
  }

  const row = Array.isArray(data) ? data[0] : data;
  const status = String(row?.result_status);

  if (
    status !== "already_actioned" &&
    status !== "confirmed" &&
    status !== "confirmed_without_ledger"
  ) {
    throw new Error("The scheduler returned an invalid confirmation result.");
  }

  return {
    status: status as
      | "already_actioned"
      | "confirmed"
      | "confirmed_without_ledger",
    transactionId: row?.result_transaction_id
      ? String(row.result_transaction_id)
      : null,
  };
}
