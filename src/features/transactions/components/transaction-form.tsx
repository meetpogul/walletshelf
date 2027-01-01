"use client";

import * as React from "react";
import { useWatch } from "react-hook-form";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from "lucide-react";

import { ActionStatus } from "@/components/ui/action-status";
import { Button } from "@/components/ui/button";
import { useFormSteps } from "@/components/ui/form-steps";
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
import { useMediaQuery } from "@/lib/ui/use-media-query";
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

// Field names on each screen of a small display.
const FIRST_SCREEN = ["amount", "account_id", "date"] as const;
const STEP_FIELDS = [[...FIRST_SCREEN], ["category_id", "to_account_id"]];

type TransactionFormProps = {
  accounts: Account[];
  categories: Category[];
  goals?: Goal[];
  projects?: Project[];
  transaction?: Transaction;
  initialType?: TransactionType;
  initialAccountId?: string;
  onSaved?: () => void;
  onTypedChange?: (typed: boolean) => void;
};

export function TransactionFormContainer({
  accounts,
  categories,
  goals = [],
  projects = [],
  transaction,
  initialType,
  initialAccountId,
  onSaved,
  onTypedChange,
}: TransactionFormProps) {
  const formRef = React.useRef<HTMLFormElement>(null);
  const lastSubmitAt = React.useRef(0);
  const handledState = React.useRef<ActionState | null>(null);
  const [showKeypad, setShowKeypad] = React.useState(!transaction);
  // A loan or debt keeps its own record of this figure, so it is fixed here.
  const linked = Boolean(transaction?.debt_event_id || transaction?.loan_id);
  const [state, formAction, isPending] = React.useActionState(
    async (_previous: ActionState, formData: FormData) => {
      const result = await queueTransactionSave(formData, transaction);
      if (result.ok) {
        // The pad is ready again for the next entry.
        if (!transaction) setShowKeypad(true);
        onSaved?.();
      }

      return result;
    },
    emptyActionState,
  );
  // Small screens take a new entry in two screens, and ask for the category.
  const small = useMediaQuery("(max-width: 639px), (max-height: 759px)");
  const { form, values, visibleCategories, resetForNextEntry } =
    useTransactionForm({
      accounts,
      categories,
      transaction,
      initialType,
      initialAccountId,
      askCategory: small && !transaction,
    });
  const { type } = values;
  // "349+20" left on the pad is added up before it is checked or saved.
  const addUp = () => {
    const typed = String(form.getValues("amount") ?? "");
    const total = evaluateExpression(typed);
    if (total !== typed) form.setValue("amount", total);
  };
  const steps = useFormSteps({
    fields: STEP_FIELDS,
    errors: Object.keys({ ...state.fieldErrors, ...form.formState.errors }),
    validate: () => {
      addUp();
      return form.trigger([...FIRST_SCREEN]);
    },
    stepped: small,
  });
  const onDetails = steps.stepped && steps.step === 1;
  const onAmount = steps.stepped && steps.step === 0;
  // In two screens the pad is the only way to type the amount.
  const padShown = !linked && (steps.stepped ? onAmount : showKeypad);
  const resetSteps = steps.reset;

  React.useEffect(() => {
    // Once per save: later data refreshes must not clear what is being typed.
    if (state.ok && handledState.current !== state) {
      handledState.current = state;
      triggerHaptic(20);
      if (!transaction) {
        resetForNextEntry();
        resetSteps();
      }
    }
  }, [resetForNextEntry, resetSteps, state, transaction]);

  // Tells the drawer whether closing it would lose something.
  const [merchant, note] = useWatch({
    control: form.control,
    name: ["merchant_name", "note"],
  });
  const typed = transaction
    ? form.formState.isDirty
    : Boolean(values.amount || merchant || note);
  React.useEffect(() => {
    onTypedChange?.(typed);
  }, [onTypedChange, typed]);

  // A problem in a field the pad is covering has to be seen.
  const fieldError =
    state.fieldErrors?.account_id ||
    state.fieldErrors?.to_account_id ||
    state.fieldErrors?.category_id ||
    state.fieldErrors?.date;
  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (fieldError) setShowKeypad(false);
  }, [fieldError, state]);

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
      onKeyDown={(event) => {
        // Enter moves on from the first screen; it never saves from there.
        if (onAmount && event.key === "Enter") {
          if ((event.target as HTMLElement).tagName !== "INPUT") return;
          event.preventDefault();
          void steps.next();
        }
      }}
      onSubmit={(event) => {
        if (onAmount) {
          event.preventDefault();
          void steps.next();
          return;
        }
        addUp();
        void form.handleSubmit((data) => submitFormData(String(data.amount)))(
          event,
        );
      }}
      ref={formRef}
    >
      {transaction ? (
        <input name="id" type="hidden" value={transaction.id} />
      ) : null}
      <input type="hidden" {...form.register("type")} />

      {/* The second screen needs the room, and the type is already chosen. */}
      <div
        className={cn(
          "bg-muted shrink-0 rounded-xl p-1 select-none",
          onDetails ? "hidden" : "flex",
        )}
      >
        {TRANSACTION_TYPES.map((item) => (
          <button
            aria-pressed={type === item}
            disabled={linked && type !== item}
            className={cn(
              "disabled:opacity-40",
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

      {onDetails ? (
        <button
          className="border-border flex min-h-14 shrink-0 items-center gap-3 rounded-2xl border px-3 text-left"
          onClick={steps.back}
          type="button"
        >
          <ArrowLeftIcon aria-hidden="true" className="size-5 shrink-0" />
          <span className="min-w-0 flex-1 truncate font-mono text-2xl font-bold tabular-nums">
            {formatCurrency(amountNumber)}
          </span>
          <span className="text-muted-foreground shrink-0 text-sm">
            {TRANSACTION_TYPE_LABELS[type]}
          </span>
          <span className="text-primary shrink-0 text-sm font-semibold">
            Change
          </span>
        </button>
      ) : null}

      {/* Screens are hidden, not removed, so Save reads every field. */}
      <div className={cn(onDetails && "hidden")}>
        <AmountField
          error={errors.amount}
          form={form}
          keypadOnly={steps.stepped}
          readOnly={linked}
          setShowKeypad={setShowKeypad}
          showKeypad={padShown}
        />
        {linked ? (
          <p className="text-muted-foreground mt-1 text-xs">
            This entry belongs to a loan or debt. To change the amount, delete
            it and record the payment again.
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2.5" data-testid="transaction-fields">
        <TransactionFormFields
          accounts={accounts}
          categories={visibleCategories}
          categoryLimit={steps.stepped ? 12 : 8}
          screen={steps.stepped ? steps.step : undefined}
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
      </div>

      {/* Stays in reach at the bottom while the fields above scroll. */}
      <div className="bg-background sticky bottom-[var(--form-footer-offset,0px)] z-10 flex flex-col gap-2 pt-2">
        {padShown && !onDetails ? (
          <Keypad
            className={
              steps.stepped
                ? undefined
                : "[@media(hover:hover)_and_(pointer:fine)]:hidden"
            }
            onChange={(amount) =>
              form.setValue("amount", amount, {
                shouldDirty: true,
                // A complaint already showing goes as soon as it is fixed.
                shouldValidate:
                  form.formState.isSubmitted || Boolean(errors.amount),
              })
            }
            onDone={() =>
              steps.stepped ? void steps.next() : setShowKeypad(false)
            }
            value={values.amount}
          />
        ) : null}
        <ActionStatus state={visibleState} />
        {onAmount ? (
          // Keyed apart from Save: sharing one button would let the click on
          // Next go on to submit the form.
          <Button
            key="next"
            className="h-12 rounded-xl text-base font-semibold"
            disabled={accounts.length === 0 || needsSecondAccount}
            onClick={() => void steps.next()}
            type="button"
          >
            Next
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
        ) : (
          <Button
            key="save"
            className="h-12 rounded-xl text-base font-semibold"
            disabled={isPending || accounts.length === 0 || needsSecondAccount}
          >
            <CheckIcon data-icon="inline-start" />
            {isPending ? "Saving..." : saveLabel}
          </Button>
        )}
      </div>
    </form>
  );
}
