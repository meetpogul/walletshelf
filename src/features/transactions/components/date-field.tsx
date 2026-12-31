import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";

import { FormDateInput } from "@/components/ui/form-date-input";
import { todayInputValue } from "@/features/transactions/domain/format";
import { fromIso, toIso } from "@/lib/date-text";

import type { TransactionFormValues } from "@/features/transactions/domain/transaction.schema";
import type { UseFormReturn } from "react-hook-form";

type DateFieldProps = {
  form: UseFormReturn<TransactionFormValues>;
  value: string;
  error?: string;
  onFocus?: () => void;
  // Choose from the calendar only, so no phone keyboard opens.
  pickerOnly?: boolean;
};

const STEPS = [
  { label: "Previous day", days: -1, icon: ChevronLeftIcon },
  { label: "Next day", days: 1, icon: ChevronRightIcon },
];

export function DateField({
  form,
  value,
  error,
  onFocus,
  pickerOnly,
}: DateFieldProps) {
  const shift = (days: number) => {
    // A half-typed date steps from today.
    const from = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : todayInputValue();
    const day = fromIso(from);
    day.setDate(day.getDate() + days);
    form.setValue("date", toIso(day), {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  // Money is entered once it has moved. An entry already dated ahead keeps it.
  const today = todayInputValue();
  const max = form.formState.defaultValues?.date;
  const latest = max && max > today ? max : today;

  const [previous, next] = STEPS.map(({ label, days, icon: Icon }) => (
    <button
      aria-label={label}
      className="border-border flex size-11 shrink-0 items-center justify-center rounded-xl border disabled:opacity-40"
      disabled={days > 0 && value >= latest}
      key={label}
      onClick={() => shift(days)}
      type="button"
    >
      <Icon aria-hidden="true" className="size-5" />
    </button>
  ));

  return (
    <div>
      <div className="flex items-start gap-2">
        {previous}
        <FormDateInput
          aria-invalid={Boolean(error)}
          aria-label="Date"
          className="h-11 rounded-xl text-center text-sm"
          control={form.control}
          id="date"
          max={latest}
          name="date"
          onFocus={onFocus}
          pickerOnly={pickerOnly}
        />
        {next}
      </div>
      {error ? (
        <p className="text-destructive mt-1 text-xs" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
