"use client";

import * as React from "react";
import { CheckIcon } from "lucide-react";

import { ActionStatus } from "@/components/ui/action-status";
import { Button } from "@/components/ui/button";
import { evaluateExpression, Keypad } from "@/components/ui/keypad";
import { formatCurrency } from "@/features/transactions/domain/format";
import {
  TRANSACTION_TYPE_LABELS,
  TRANSACTION_TYPES,
} from "@/features/transactions/domain/constants";
import { queueTransactionSave } from "@/features/transactions/hooks/queue-transaction-change";
import { useTransactionForm } from "@/features/transactions/hooks/use-transaction-form";
import {
  emptyActionState,
  OFFLINE_ACTION_QUEUED_MESSAGE,
} from "@/lib/actions/state";
import { triggerHaptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";

import { AmountField } from "./amount-field";
import { TransactionFormFields } from "./transaction-form-fields";

import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";
import type { Goal } from "@/features/goals/domain/types";
import type { Project } from "@/features/projects/domain/types";
import type {
  Transaction,
  TransactionType,
} from "@/features/transactions/domain/types";
import type { ActionState } from "@/lib/actions/state";

type TransactionFormProps = {
  accounts: Account[];
  categories: Category[];
  goals?: Goal[];
  projects?: Project[];
  transaction?: Transaction;
  initialType?: TransactionType;
  onSaved?: () => void;
};

export function TransactionFormContainer({
  accounts,
  categories,
  goals = [],
  projects = [],
  transaction,
  initialType,
  onSaved,
}: TransactionFormProps) {
  const formRef = React.useRef<HTMLFormElement>(null);
  const lastSubmitAt = React.useRef(0);
  const handledState = React.useRef<ActionState | null>(null);
  const [showKeypad, setShowKeypad] = React.useState(!transaction);
  const [state, formAction, isPending] = React.useActionState(
    async (_previous: ActionState, formData: FormData) => {
      const result = await queueTransactionSave(formData, transaction);
      if (result.ok) onSaved?.();

      return result;
    },
    emptyActionState,
  );
  const { form, values, visibleCategories, resetForNextEntry } =
    useTransactionForm({ accounts, categories, transaction, initialType });
  const { type } = values;

  React.useEffect(() => {
    // Once per save: later data refreshes must not clear what is being typed.
    if (state.ok && handledState.current !== state) {
      handledState.current = state;
      triggerHaptic(20);
      if (!transaction) resetForNextEntry();
    }
  }, [resetForNextEntry, state, transaction]);

  const submitFormData = (amount: string) => {
    // A double or triple tap on Save must add only one entry.
    if (!formRef.current || Date.now() - lastSubmitAt.current < 800) return;
    lastSubmitAt.current = Date.now();

    const formData = new FormData(formRef.current);
    formData.set("amount", evaluateExpression(amount));
    React.startTransition(() => formAction(formData));
  };

  const errors: Partial<Record<string, string>> = {};
  for (const [field, message] of Object.entries(state.fieldErrors ?? {})) {
    errors[field] = String(message);
  }
  for (const [field, error] of Object.entries(form.formState.errors)) {
    if (error?.message) errors[field] = String(error.message);
  }

  const amountNumber = Number(evaluateExpression(values.amount));
  const saveLabel = transaction
    ? "Update transaction"
    : `Save ${TRANSACTION_TYPE_LABELS[type].toLowerCase()}${
        amountNumber > 0 ? ` · ${formatCurrency(amountNumber)}` : ""
      }`;
  const visibleState =
    transaction?.syncPending && !state.message
      ? { fieldErrors: {}, message: OFFLINE_ACTION_QUEUED_MESSAGE, ok: true }
      : state;
  const needsSecondAccount = type === "transfer" && accounts.length < 2;

  return (
    <form
      className="flex flex-col gap-2.5"
      onSubmit={(event) =>
        void form.handleSubmit((data) => submitFormData(String(data.amount)))(
          event,
        )
      }
      ref={formRef}
    >
      {transaction ? (
        <input name="id" type="hidden" value={transaction.id} />
      ) : null}
      <input type="hidden" {...form.register("type")} />

      <div className="bg-muted flex shrink-0 rounded-xl p-1 select-none">
        {TRANSACTION_TYPES.map((item) => (
          <button
            aria-pressed={type === item}
            className={cn(
              "min-h-11 flex-1 rounded-lg text-sm font-semibold",
              type === item
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground",
            )}
            key={item}
            onClick={() =>
              form.setValue("type", item, {
                shouldDirty: true,
                shouldValidate: form.formState.isSubmitted,
              })
            }
            type="button"
          >
            {TRANSACTION_TYPE_LABELS[item]}
          </button>
        ))}
      </div>

      <AmountField
        error={errors.amount}
        form={form}
        setShowKeypad={setShowKeypad}
        showKeypad={showKeypad}
      />

      <TransactionFormFields
        accounts={accounts}
        categories={visibleCategories}
        detailsOpen={Boolean(
          transaction?.note ||
          transaction?.project_id ||
          transaction?.savings_goal_id,
        )}
        errors={errors}
        form={form}
        goals={goals}
        onTyping={() => setShowKeypad(false)}
        projects={projects}
        values={values}
      />

      {/* Stays in reach at the bottom while the fields above scroll. */}
      <div className="bg-background sticky bottom-[var(--form-footer-offset,0px)] z-10 flex flex-col gap-2 pt-2">
        {showKeypad ? (
          <Keypad
            className="[@media(hover:hover)_and_(pointer:fine)]:hidden"
            onChange={(amount) =>
              form.setValue("amount", amount, {
                shouldDirty: true,
                shouldValidate: form.formState.isSubmitted,
              })
            }
            onDone={() => setShowKeypad(false)}
            value={values.amount}
          />
        ) : null}
        <ActionStatus state={visibleState} />
        <Button
          className="h-12 rounded-xl text-base font-semibold"
          disabled={isPending || accounts.length === 0 || needsSecondAccount}
        >
          <CheckIcon data-icon="inline-start" />
          {isPending ? "Saving..." : saveLabel}
        </Button>
      </div>
    </form>
  );
}
