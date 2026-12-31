"use client";

import { useState, type FormEvent, type ReactNode } from "react";

import { formatCurrency } from "@/features/transactions/domain/format";
import { queueTransactionDelete } from "@/features/transactions/hooks/queue-transaction-change";
import { errorHaptic, successHaptic } from "@/lib/native/haptics";

import type { Transaction } from "@/features/transactions/domain/types";

export function DeleteTransactionForm({
  children,
  className,
  onDeleted,
  transaction,
}: {
  children: ReactNode;
  className?: string;
  onDeleted?: () => void;
  transaction: Transaction;
}) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (deleting) return;
    // One stray tap must not remove money from the books.
    const name =
      transaction.merchant_name ||
      transaction.note ||
      transaction.categories?.name;
    const which = `${formatCurrency(transaction.amount)}${name ? ` (${name})` : ""}`;
    if (!window.confirm(`Delete this entry of ${which}?`)) return;
    setDeleting(true);
    setError("");

    try {
      await queueTransactionDelete(transaction);
      // Feedback only: it must never make a saved delete look like a failure.
      void successHaptic().catch(() => undefined);
      onDeleted?.();
    } catch {
      setError("Could not delete on this device. Please try again.");
      void errorHaptic().catch(() => undefined);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <form className={className} onSubmit={handleSubmit}>
      {children}
      {error ? (
        <p className="text-destructive mt-1 text-xs" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
