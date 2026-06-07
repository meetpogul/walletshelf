import { ChevronDownIcon, RefreshCwIcon } from "lucide-react";
import { useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FOREIGN_CURRENCIES } from "@/features/subscriptions/domain/constants";
import { useCurrencyRate } from "@/features/subscriptions/hooks/use-currency-rate";

import type { Category } from "@/features/categories/domain/types";
import type { SubscriptionFormValues } from "@/features/subscriptions/domain/subscription.schema";
import type { ActionState } from "@/lib/actions/state";
import type {
  Control,
  FieldErrors,
  UseFormRegister,
  UseFormSetValue,
} from "react-hook-form";

type SubscriptionAdvancedOptionsProps = {
  categories: Category[];
  control: Control<SubscriptionFormValues>;
  errors: FieldErrors<SubscriptionFormValues>;
  isForeign: boolean;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  register: UseFormRegister<SubscriptionFormValues>;
  setValue: UseFormSetValue<SubscriptionFormValues>;
  state: ActionState;
};

export function SubscriptionAdvancedOptions({
  categories,
  control,
  errors,
  isForeign,
  onOpenChange,
  open,
  register,
  setValue,
  state,
}: SubscriptionAdvancedOptionsProps) {
  const foreignCurrency = useWatch({ control, name: "foreign_currency" });
  const foreignAmount = useWatch({ control, name: "foreign_amount" });
  const rate = useCurrencyRate(
    foreignCurrency === "CAD" || foreignCurrency === "EUR"
      ? foreignCurrency
      : "USD",
    isForeign,
  );
  const numericForeignAmount = Number(
    String(foreignAmount ?? "").replace(/,/g, ""),
  );
  const estimatedInr =
    Number.isFinite(numericForeignAmount) && rate.data
      ? Math.round(numericForeignAmount * rate.data.rate * 100) / 100
      : null;

  return (
    <details
      className="border-border rounded-lg border"
      open={open}
      onToggle={(event) => onOpenChange(event.currentTarget.open)}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-3 text-sm font-medium">
        Advanced options
        <ChevronDownIcon className="size-4" />
      </summary>
      <div className="border-border flex flex-col gap-4 border-t p-3">
        <label className="flex items-center gap-2 text-sm">
          <input
            className="border-input size-4 rounded"
            type="checkbox"
            {...register("is_foreign")}
          />
          Billed in foreign currency
        </label>
        {isForeign ? (
          <div className="flex flex-col gap-3">
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField htmlFor="foreign_currency" label="Currency">
                <Select id="foreign_currency" {...register("foreign_currency")}>
                  {FOREIGN_CURRENCIES.map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField
                error={
                  errors.foreign_amount?.message ??
                  state.fieldErrors?.foreign_amount
                }
                htmlFor="foreign_amount"
                label="Foreign amount"
              >
                <Input
                  id="foreign_amount"
                  inputMode="decimal"
                  {...register("foreign_amount")}
                />
              </FormField>
            </div>
            {estimatedInr !== null ? (
              <div className="border-border flex items-center justify-between gap-3 rounded-md border p-3">
                <p className="text-muted-foreground text-xs">
                  Estimated INR {estimatedInr.toLocaleString("en-IN")}
                  {" at "}
                  {rate.data?.rate.toFixed(4)}
                </p>
                <Button
                  onClick={() =>
                    setValue("amount", String(estimatedInr), {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Use estimate
                </Button>
              </div>
            ) : rate.isError ? (
              <div className="flex items-center justify-between gap-3">
                <p className="text-muted-foreground text-xs">
                  Rate unavailable. Enter the INR amount charged by your bank.
                </p>
                <Button
                  aria-label="Retry exchange rate"
                  onClick={() => void rate.refetch()}
                  size="icon"
                  type="button"
                  variant="ghost"
                >
                  <RefreshCwIcon />
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField htmlFor="subscription_category_id" label="Category">
            <Select id="subscription_category_id" {...register("category_id")}>
              <option value="">No category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField
            error={errors.url?.message ?? state.fieldErrors?.url}
            htmlFor="subscription_url"
            label="Provider URL"
          >
            <Input id="subscription_url" {...register("url")} />
          </FormField>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField htmlFor="trial_end_date" label="Trial ends">
            <Input
              id="trial_end_date"
              type="date"
              {...register("trial_end_date")}
            />
          </FormField>
          <FormField htmlFor="last_used_date" label="Last used">
            <Input
              id="last_used_date"
              type="date"
              {...register("last_used_date")}
            />
          </FormField>
        </div>
        <FormField htmlFor="reminder_days" label="Reminder days">
          <Input
            id="reminder_days"
            inputMode="numeric"
            {...register("reminder_days")}
          />
        </FormField>
        <FormField htmlFor="subscription_notes" label="Notes">
          <Textarea id="subscription_notes" {...register("notes")} />
        </FormField>
      </div>
    </details>
  );
}
