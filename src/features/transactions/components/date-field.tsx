import { Input } from "@/components/ui/input";
import {
  todayInputValue,
  yesterdayInputValue,
} from "@/features/transactions/domain/format";
import { cn } from "@/lib/utils";

import type { TransactionFormValues } from "@/features/transactions/domain/transaction.schema";
import type { UseFormReturn } from "react-hook-form";

type DateFieldProps = {
  form: UseFormReturn<TransactionFormValues>;
  value: string;
  error?: string;
};

export function DateField({ form, value, error }: DateFieldProps) {
  const quickDates = [
    { label: "Today", date: todayInputValue() },
    { label: "Yesterday", date: yesterdayInputValue() },
  ];

  return (
    <div>
      <div className="flex gap-2">
        {quickDates.map((quick) => (
          <button
            aria-pressed={value === quick.date}
            className={cn(
              "min-h-11 rounded-xl border px-3 text-xs font-medium",
              value === quick.date &&
                "border-primary bg-primary/10 font-semibold",
            )}
            key={quick.label}
            onClick={() =>
              form.setValue("date", quick.date, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            type="button"
          >
            {quick.label}
          </button>
        ))}
        <Input
          aria-invalid={Boolean(error)}
          aria-label="Date"
          className="h-11 min-w-0 flex-1 rounded-xl text-sm"
          id="date"
          type="date"
          {...form.register("date")}
        />
      </div>
      {error ? (
        <p className="text-destructive mt-1 text-xs" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
