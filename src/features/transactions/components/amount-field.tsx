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
  setShowKeypad: (show: boolean) => void;
};

export function AmountField({
  form,
  error,
  showKeypad,
  setShowKeypad,
}: AmountFieldProps) {
  return (
    <div>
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
          {...form.register("amount", {
            onBlur: (e) => {
              form.setValue("amount", evaluateExpression(e.target.value), {
                shouldDirty: true,
                shouldValidate: true,
              });
            },
          })}
        />
        <button
          aria-label={showKeypad ? "Hide number pad" : "Show number pad"}
          className={cn(
            "text-muted-foreground flex size-11 shrink-0 items-center justify-center rounded-xl [@media(hover:hover)_and_(pointer:fine)]:hidden",
            showKeypad && "bg-primary/10 text-primary",
          )}
          onClick={() => setShowKeypad(!showKeypad)}
          title={showKeypad ? "Hide numeric keypad" : "Show numeric keypad"}
          type="button"
        >
          <CalculatorIcon className="size-5" />
        </button>
      </div>
      {error ? (
        <p className="text-destructive mt-1 text-xs" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
