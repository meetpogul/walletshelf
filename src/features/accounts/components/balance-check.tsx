"use client";

import { useState, type FormEvent } from "react";
import { CheckIcon, PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { evaluateExpression } from "@/components/ui/keypad";
import { formatCurrency } from "@/features/transactions/domain/format";
import { queueBalanceAdjustment } from "@/features/transactions/hooks/queue-transaction-change";
import { useAppUiState } from "@/lib/ui/use-app-ui-state";

import type { Account } from "@/features/accounts/domain/types";

// Compares an account with what the bank, wallet or card really says, and
// records whatever cannot be explained. `account` includes entries still
// waiting to sync, so the gap closes as missed entries are added.
export function BalanceCheck({
  account,
  onDone,
}: {
  account: Account;
  onDone: () => void;
}) {
  const [typed, setTyped] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const { setTransactionDrawerOpen } = useAppUiState();
  const card = account.type === "credit_card";
  // A card is asked about what is owed, which is the balance turned around.
  const shown = card ? 0 - account.balance : account.balance;
  const real = /[0-9]/.test(typed) ? Number(evaluateExpression(typed)) : null;
  const gap = real === null ? 0 : Math.round((real - shown) * 100) / 100;
  // Below zero when there is less money than the books say.
  const change = card ? 0 - gap : gap;

  async function save(event: FormEvent) {
    event.preventDefault();
    if (saving || !change) return;
    setSaving(true);
    setError("");

    try {
      await queueBalanceAdjustment(account.id, change);
      onDone();
    } catch {
      setError("Could not save on this device. Please try again.");
      setSaving(false);
    }
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={save}>
      <p className="text-sm">
        {card ? "The app says you owe " : "The app shows "}
        <strong className="tabular-nums">{formatCurrency(shown)}</strong>
      </p>
      <FormField
        htmlFor="real_balance"
        label={card ? "What you owe now" : "What is really there now"}
      >
        <Input
          autoComplete="off"
          autoFocus
          id="real_balance"
          inputMode="decimal"
          onChange={(event) => setTyped(event.target.value)}
          placeholder="0"
          value={typed}
        />
      </FormField>

      <div aria-live="polite" role="status">
        {real === null ? null : change === 0 ? (
          <p className="text-positive text-sm font-semibold">
            It matches. Nothing to record.
          </p>
        ) : (
          <div className="border-border rounded-xl border p-3">
            <p
              className={`text-2xl font-bold tabular-nums ${change < 0 ? "text-destructive" : "text-positive"}`}
            >
              {change < 0 ? "−" : "+"}
              {formatCurrency(Math.abs(change))}
            </p>
            <p className="text-muted-foreground text-sm">
              {card
                ? `You owe ${change < 0 ? "more" : "less"} than the app shows.`
                : `${change < 0 ? "Less" : "More"} money than the app shows.`}{" "}
              Add the entries you remember, or save the rest as unaccounted. It
              is not counted as income or spending.
            </p>
          </div>
        )}
      </div>

      {error ? (
        <p className="text-destructive text-xs" role="alert">
          {error}
        </p>
      ) : null}
      {change ? (
        <Button
          onClick={() =>
            setTransactionDrawerOpen(
              true,
              change < 0 ? "expense" : "income",
              account.id,
            )
          }
          type="button"
          variant="outline"
        >
          <PlusIcon data-icon="inline-start" />
          Add a missed entry
        </Button>
      ) : null}
      <Button className="h-11" disabled={saving || !change}>
        <CheckIcon data-icon="inline-start" />
        {saving ? "Saving..." : "Save as unaccounted"}
      </Button>
    </form>
  );
}
