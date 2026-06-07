import { ChevronDownIcon } from "lucide-react";

import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

import type { Category } from "@/features/categories/domain/types";
import type { RecurringRuleFormValues } from "@/features/recurring/domain/recurring.schema";
import type { ActionState } from "@/lib/actions/state";
import type { FieldErrors, UseFormRegister } from "react-hook-form";

type ScheduleAdvancedOptionsProps = {
  categories: Category[];
  errors: FieldErrors<RecurringRuleFormValues>;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  register: UseFormRegister<RecurringRuleFormValues>;
  standard: boolean;
  state: ActionState;
};

export function ScheduleAdvancedOptions({
  categories,
  errors,
  onOpenChange,
  open,
  register,
  standard,
  state,
}: ScheduleAdvancedOptionsProps) {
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
        {standard ? (
          <FormField htmlFor="schedule_category_id" label="Category">
            <Select id="schedule_category_id" {...register("category_id")}>
              <option value="">No category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </FormField>
        ) : null}
        <FormField
          error={errors.end_date?.message ?? state.fieldErrors?.end_date}
          htmlFor="schedule_end_date"
          label="End date"
        >
          <Input id="schedule_end_date" type="date" {...register("end_date")} />
        </FormField>
        <FormField htmlFor="schedule_note" label="Notes">
          <Textarea
            id="schedule_note"
            placeholder="Optional details"
            {...register("note")}
          />
        </FormField>
      </div>
    </details>
  );
}
