import { z } from "zod";

// Why the server turned down an out-of-date change.
export type SkipReason = "deleted_elsewhere" | "newer_edit";

// A change made on a device, waiting to be applied on the server. The names
// match entries already queued by earlier versions of the app.
export const TRANSACTION_CHANGE_ACTIONS = [
  "createTransactionAction",
  "updateTransactionAction",
  "deleteTransactionAction",
] as const;

export type TransactionChangeAction =
  (typeof TRANSACTION_CHANGE_ACTIONS)[number];

export const transactionChangeSchema = z.object({
  id: z.uuid(),
  action: z.enum(TRANSACTION_CHANGE_ACTIONS),
  // How long ago the change was made. Absent from older versions of the app.
  ageMs: z.number().nonnegative().optional(),
  payload: z.record(z.string(), z.string()),
});

export type TransactionChange = z.infer<typeof transactionChangeSchema>;

// "rejected" will never succeed as sent; "retry" may succeed later.
export type TransactionChangeResult =
  | { id: string; status: "applied" }
  | { id: string; status: "skipped"; reason: SkipReason }
  | { id: string; status: "rejected" | "retry"; error: string };

export function isTransactionChangeAction(
  action: string,
): action is TransactionChangeAction {
  return (TRANSACTION_CHANGE_ACTIONS as readonly string[]).includes(action);
}
