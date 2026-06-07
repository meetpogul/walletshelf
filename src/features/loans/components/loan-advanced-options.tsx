import { ChevronDownIcon } from "lucide-react";

import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  INFORMAL_LOAN_MODES,
  INFORMAL_LOAN_MODE_LABELS,
  INTEREST_TYPES,
  INTEREST_TYPE_LABELS,
  LOAN_PENALTY_TYPES,
  LOAN_PENALTY_TYPE_LABELS,
  LOAN_TYPES,
  LOAN_TYPE_LABELS,
} from "@/features/loans/domain/constants";

import type { LoanFormValues } from "@/features/loans/domain/loan.schema";
import type { ActionState } from "@/lib/actions/state";
import type { FieldErrors, UseFormRegister } from "react-hook-form";

type LoanAdvancedOptionsProps = {
  errors: FieldErrors<LoanFormValues>;
  loanKind: LoanFormValues["loan_kind"];
  open: boolean;
  register: UseFormRegister<LoanFormValues>;
  state: ActionState;
  onOpenChange: (open: boolean) => void;
};

export function LoanAdvancedOptions({
  errors,
  loanKind,
  onOpenChange,
  open,
  register,
  state,
}: LoanAdvancedOptionsProps) {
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
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField htmlFor="loan_type" label="Loan purpose">
            <Select id="loan_type" {...register("loan_type")}>
              {LOAN_TYPES.map((type) => (
                <option key={type} value={type}>
                  {LOAN_TYPE_LABELS[type]}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField htmlFor="lender_name" label="Lender">
            <Input
              id="lender_name"
              placeholder="Bank or person"
              {...register("lender_name")}
            />
          </FormField>
        </div>
        {loanKind === "informal" ? (
          <FormField
            error={
              errors.informal_mode?.message ?? state.fieldErrors?.informal_mode
            }
            htmlFor="informal_mode"
            label="Informal repayment mode"
          >
            <Select id="informal_mode" {...register("informal_mode")}>
              <option value="">Choose mode</option>
              {INFORMAL_LOAN_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {INFORMAL_LOAN_MODE_LABELS[mode]}
                </option>
              ))}
            </Select>
          </FormField>
        ) : (
          <input name="informal_mode" type="hidden" value="" />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField htmlFor="interest_type" label="Interest method">
            <Select id="interest_type" {...register("interest_type")}>
              {INTEREST_TYPES.map((type) => (
                <option key={type} value={type}>
                  {INTEREST_TYPE_LABELS[type]}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField htmlFor="outstanding_amount" label="Current outstanding">
            <Input
              id="outstanding_amount"
              inputMode="decimal"
              placeholder="Defaults to principal"
              {...register("outstanding_amount")}
            />
          </FormField>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField htmlFor="penalty_type" label="Late penalty">
            <Select id="penalty_type" {...register("penalty_type")}>
              {LOAN_PENALTY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {LOAN_PENALTY_TYPE_LABELS[type]}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField htmlFor="penalty_amount" label="Penalty amount">
            <Input
              id="penalty_amount"
              inputMode="decimal"
              {...register("penalty_amount")}
            />
          </FormField>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField htmlFor="emi_reminder_days" label="Reminder days">
            <Input
              id="emi_reminder_days"
              inputMode="numeric"
              {...register("emi_reminder_days")}
            />
          </FormField>
          <FormField htmlFor="low_balance_threshold" label="Balance alert">
            <Input
              id="low_balance_threshold"
              inputMode="decimal"
              placeholder="Optional"
              {...register("low_balance_threshold")}
            />
          </FormField>
        </div>
        <FormField htmlFor="loan_notes" label="Notes">
          <Textarea id="loan_notes" {...register("notes")} />
        </FormField>
      </div>
    </details>
  );
}
