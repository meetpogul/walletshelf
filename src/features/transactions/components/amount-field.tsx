import { CalculatorIcon } from "lucide-react";

import { Input } from "@/components/ui/input";
import { evaluateExpression } from "@/components/ui/keypad";
import { cn } from "@/lib/utils";

import type { TransactionFormValues } from "@/features/transactions/domain/transaction.schema";
import type { UseFormReturn } from "react-hook-form";

type AmountFieldProps = {
  form: UseFormReturn<TransactionFormValues>;
  error?: string;
  showKeypad: boolean;
  // No phone keyboard and no toggle: the pad is always there.
  keypadOnly?: boolean;
  // Shown but not changeable.
  readOnly?: boolean;
  setShowKeypad: (show: boolean) => void;
};

export function AmountField({
  form,
  error,
  showKeypad,
  keypadOnly,
  readOnly,
  setShowKeypad,
}: AmountFieldProps) {
  return (
    <div className="relative">
      <div className="border-border focus-within:border-primary relative flex items-center rounded-2xl border px-3">
        <span
          aria-hidden="true"
          className="text-muted-foreground text-2xl font-semibold"
        >
          ₹
        </span>
        <Input
          aria-invalid={Boolean(error)}
          aria-label="Amount"
          autoComplete="off"
          autoFocus
          className="h-14 min-w-0 flex-1 border-0 bg-transparent px-2 font-mono text-4xl font-bold tracking-tight shadow-none focus-visible:ring-0"
          id="amount"
          inputMode={showKeypad ? "none" : "decimal"}
          placeholder="0"
          readOnly={readOnly}
          {...form.register("amount", {
            // Leaving the box empty is not a mistake yet: tapping the number
            // pad or another type does that. Next and Save still check it.
            onBlur: (e) => {
              const total = evaluateExpression(e.target.value);
              form.setValue("amount", total, {
                shouldDirty: true,
                shouldValidate: total !== "",
              });
            },
          })}
        />
        <button
          aria-label={showKeypad ? "Hide number pad" : "Show number pad"}
          className={cn(
            "text-muted-foreground size-11 shrink-0 items-center justify-center rounded-xl [@media(hover:hover)_and_(pointer:fine)]:hidden",
            showKeypad && "bg-primary/10 text-primary",
            keypadOnly || readOnly ? "hidden" : "flex",
          )}
          onClick={() => setShowKeypad(!showKeypad)}
          title={showKeypad ? "Hide numeric keypad" : "Show numeric keypad"}
          type="button"
        >
          <CalculatorIcon className="size-5" />
        </button>
      </div>
      {error ? (
        <p
          className={cn(
            "text-destructive text-xs",
            // On the pad screen there is no spare line, so it sits in the box.
            keypadOnly
              ? "pointer-events-none absolute inset-x-3 bottom-0.5 text-right"
              : "mt-1",
          )}
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
