import * as React from "react";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Keypad, evaluateExpression } from "@/components/ui/keypad";
import { cn } from "@/lib/utils";
import type {
  UseFormRegister,
  UseFormSetValue,
  FieldErrors,
} from "react-hook-form";
import type { TransactionFormValues } from "@/features/transactions/domain/transaction.schema";
import type { ActionState } from "@/lib/actions/state";

export type AmountFieldProps = {
  register: UseFormRegister<TransactionFormValues>;
  setValue: UseFormSetValue<TransactionFormValues>;
  errors: FieldErrors<TransactionFormValues>;
  state: ActionState;
  showKeypad: boolean;
  setShowKeypad: React.Dispatch<React.SetStateAction<boolean>>;
  amount: string;
};

export function AmountField({
  register,
  setValue,
  errors,
  state,
  showKeypad,
  setShowKeypad,
  amount,
}: AmountFieldProps) {
  return (
    <FormField
      error={errors.amount?.message ?? state.fieldErrors?.amount}
      htmlFor="amount"
      label="Amount"
    >
      <div className="flex flex-col gap-2">
        <div className="relative flex items-center">
          <Input
            autoFocus
            className="h-14 text-3xl font-bold tracking-tight text-teal-600 focus-visible:ring-teal-600/30 font-mono pr-12"
            id="amount"
            inputMode={showKeypad ? "none" : "decimal"}
            placeholder="0"
            aria-invalid={!!(errors.amount ?? state.fieldErrors?.amount)}
            {...register("amount", {
              onBlur: (e) => {
                setValue("amount", evaluateExpression(e.target.value), {
                  shouldDirty: true,
                  shouldValidate: true,
                });
              },
            })}
          />
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setShowKeypad((prev) => !prev);
            }}
            className={cn(
              "absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-lg text-muted-foreground hover:text-foreground active:scale-95 transition-all cursor-pointer z-10",
              showKeypad && "text-teal-600 bg-teal-50 dark:bg-teal-950/30",
            )}
            title={showKeypad ? "Hide numeric keypad" : "Show numeric keypad"}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5"
            >
              <rect width="16" height="20" x="4" y="2" rx="2" />
              <line x1="8" x2="16" y1="6" y2="6" />
              <line x1="16" x2="16" y1="14" y2="18" />
              <path d="M16 10h.01" />
              <path d="M12 10h.01" />
              <path d="M8 10h.01" />
              <path d="M12 14h.01" />
              <path d="M8 14h.01" />
              <path d="M12 18h.01" />
              <path d="M8 18h.01" />
            </svg>
          </button>
        </div>
        {showKeypad && (
          <Keypad
            value={String(amount)}
            onChange={(v) =>
              setValue("amount", v, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            onDone={() => setShowKeypad(false)}
            className="md:hidden shadow-sm"
          />
        )}
      </div>
    </FormField>
  );
}
