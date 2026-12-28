import { FormDateInput } from "@/components/ui/form-date-input";
import { FormField } from "@/components/ui/form-field";
import { AdvancedSection, type FormSteps } from "@/components/ui/form-steps";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

import type { Category } from "@/features/categories/domain/types";
import type { RecurringRuleFormValues } from "@/features/recurring/domain/recurring.schema";
import type { ActionState } from "@/lib/actions/state";
import type { Control, FieldErrors, UseFormRegister } from "react-hook-form";

type ScheduleAdvancedOptionsProps = {
  control: Control<RecurringRuleFormValues>;
  categories: Category[];
  errors: FieldErrors<RecurringRuleFormValues>;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  steps: FormSteps;
  register: UseFormRegister<RecurringRuleFormValues>;
  standard: boolean;
  state: ActionState;
};

export function ScheduleAdvancedOptions({
  control,
  categories,
  errors,
  onOpenChange,
  open,
  register,
  standard,
  state,
  steps,
}: ScheduleAdvancedOptionsProps) {
  return (
    <AdvancedSection onOpenChange={onOpenChange} open={open} steps={steps}>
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
        <FormDateInput
          control={control}
          name="end_date"
          id="schedule_end_date"
        />
      </FormField>
      <FormField htmlFor="schedule_note" label="Notes">
        <Textarea
          id="schedule_note"
          placeholder="Optional details"
          {...register("note")}
        />
      </FormField>
    </AdvancedSection>
  );
}
