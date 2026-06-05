"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon } from "lucide-react";
import { useForm } from "react-hook-form";

import { ActionStatus } from "@/components/ui/action-status";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  INTEREST_TYPES,
  INTEREST_TYPE_LABELS,
  LOAN_TYPES,
  LOAN_TYPE_LABELS,
} from "@/features/loans/domain/constants";
import {
  loanFormSchema,
  type LoanFormValues,
} from "@/features/loans/domain/loan.schema";
import {
  createLoanAction,
  updateLoanAction,
} from "@/features/loans/server/actions";
import { useServerActionForm } from "@/lib/actions/use-server-action-form";
import { useActionInvalidation } from "@/lib/actions/use-action-invalidation";

import type { Account } from "@/features/accounts/domain/types";
import type { Loan } from "@/features/loans/domain/types";
import type { ActionState } from "@/lib/actions/state";
import type { RefObject } from "react";

type LoanFormProps = {
  accounts: Account[];
  loan?: Loan;
  formRef: RefObject<HTMLFormElement | null>;
  isPending: boolean;
  state: ActionState;
  submitFormData: () => void;
};

export function LoanForm({
  accounts,
  loan,
  formRef,
  isPending,
  state,
  submitFormData,
}: LoanFormProps) {
  const {
    formState: { errors },
    handleSubmit,
    register,
  } = useForm<LoanFormValues>({
    resolver: zodResolver(loanFormSchema, undefined, { raw: true }),
    defaultValues: {
      account_id: loan?.account_id ?? "",
      emi_amount: loan ? String(loan.emi_amount) : "",
      emi_day: loan ? String(loan.emi_day) : "1",
      emi_reminder_days: loan ? String(loan.emi_reminder_days) : "2",
      end_date: loan?.end_date ?? "",
      interest_rate: loan ? String(loan.interest_rate) : "",
      interest_type: loan?.interest_type ?? "reducing",
      is_active: loan?.is_active ?? true,
      lender_name: loan?.lender_name ?? "",
      loan_type: loan?.loan_type ?? "personal",
      low_balance_threshold: loan?.low_balance_threshold
        ? String(loan.low_balance_threshold)
        : "",
      name: loan?.name ?? "",
      next_emi_date: loan?.next_emi_date ?? "",
      notes: loan?.notes ?? "",
      outstanding_amount: loan ? String(loan.outstanding_amount) : "",
      principal_amount: loan ? String(loan.principal_amount) : "",
      start_date: loan?.start_date ?? "",
      tenure_months: loan ? String(loan.tenure_months) : "",
    },
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(submitFormData)}
      ref={formRef}
    >
      {loan ? <input name="id" type="hidden" value={loan.id} /> : null}
      <FormField
        error={errors.name?.message ?? state.fieldErrors?.name}
        htmlFor="loan_name"
        label="Name"
      >
        <Input id="loan_name" placeholder="Home loan" {...register("name")} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          error={errors.loan_type?.message ?? state.fieldErrors?.loan_type}
          htmlFor="loan_type"
          label="Type"
        >
          <Select id="loan_type" {...register("loan_type")}>
            {LOAN_TYPES.map((type) => (
              <option key={type} value={type}>
                {LOAN_TYPE_LABELS[type]}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField htmlFor="account_id" label="EMI account">
          <Select id="account_id" {...register("account_id")}>
            <option value="">No linked account</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </Select>
        </FormField>
      </div>
      <FormField htmlFor="lender_name" label="Lender">
        <Input
          id="lender_name"
          placeholder="Bank or person"
          {...register("lender_name")}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          error={
            errors.principal_amount?.message ??
            state.fieldErrors?.principal_amount
          }
          htmlFor="principal_amount"
          label="Principal"
        >
          <Input
            id="principal_amount"
            inputMode="decimal"
            {...register("principal_amount")}
          />
        </FormField>
        <FormField
          error={
            errors.outstanding_amount?.message ??
            state.fieldErrors?.outstanding_amount
          }
          htmlFor="outstanding_amount"
          label="Outstanding"
        >
          <Input
            id="outstanding_amount"
            inputMode="decimal"
            placeholder="Defaults to principal"
            {...register("outstanding_amount")}
          />
        </FormField>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          error={errors.emi_amount?.message ?? state.fieldErrors?.emi_amount}
          htmlFor="emi_amount"
          label="EMI"
        >
          <Input
            id="emi_amount"
            inputMode="decimal"
            {...register("emi_amount")}
          />
        </FormField>
        <FormField
          error={
            errors.tenure_months?.message ?? state.fieldErrors?.tenure_months
          }
          htmlFor="tenure_months"
          label="Tenure months"
        >
          <Input
            id="tenure_months"
            inputMode="numeric"
            {...register("tenure_months")}
          />
        </FormField>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          error={
            errors.interest_rate?.message ?? state.fieldErrors?.interest_rate
          }
          htmlFor="interest_rate"
          label="Interest %"
        >
          <Input
            id="interest_rate"
            inputMode="decimal"
            {...register("interest_rate")}
          />
        </FormField>
        <FormField
          error={
            errors.interest_type?.message ?? state.fieldErrors?.interest_type
          }
          htmlFor="interest_type"
          label="Interest type"
        >
          <Select id="interest_type" {...register("interest_type")}>
            {INTEREST_TYPES.map((type) => (
              <option key={type} value={type}>
                {INTEREST_TYPE_LABELS[type]}
              </option>
            ))}
          </Select>
        </FormField>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          error={errors.start_date?.message ?? state.fieldErrors?.start_date}
          htmlFor="loan_start_date"
          label="Start"
        >
          <Input id="loan_start_date" type="date" {...register("start_date")} />
        </FormField>
        <FormField
          error={errors.end_date?.message ?? state.fieldErrors?.end_date}
          htmlFor="loan_end_date"
          label="End"
        >
          <Input id="loan_end_date" type="date" {...register("end_date")} />
        </FormField>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          error={
            errors.next_emi_date?.message ?? state.fieldErrors?.next_emi_date
          }
          htmlFor="next_emi_date"
          label="Next EMI"
        >
          <Input
            id="next_emi_date"
            type="date"
            {...register("next_emi_date")}
          />
        </FormField>
        <FormField
          error={errors.emi_day?.message ?? state.fieldErrors?.emi_day}
          htmlFor="emi_day"
          label="EMI day"
        >
          <Input id="emi_day" inputMode="numeric" {...register("emi_day")} />
        </FormField>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          error={
            errors.emi_reminder_days?.message ??
            state.fieldErrors?.emi_reminder_days
          }
          htmlFor="emi_reminder_days"
          label="Reminder days"
        >
          <Input
            id="emi_reminder_days"
            inputMode="numeric"
            {...register("emi_reminder_days")}
          />
        </FormField>
        <FormField
          error={
            errors.low_balance_threshold?.message ??
            state.fieldErrors?.low_balance_threshold
          }
          htmlFor="low_balance_threshold"
          label="Low balance alert"
        >
          <Input
            id="low_balance_threshold"
            inputMode="decimal"
            placeholder="Optional"
            {...register("low_balance_threshold")}
          />
        </FormField>
      </div>
      <FormField htmlFor="loan_notes" label="Notes">
        <Textarea
          id="loan_notes"
          placeholder="Optional"
          {...register("notes")}
        />
      </FormField>
      <label className="flex items-center gap-2 text-sm">
        <input
          className="border-input size-4 rounded"
          type="checkbox"
          {...register("is_active")}
        />
        Active
      </label>
      <ActionStatus state={state} />
      <Button className="h-11 w-full" disabled={isPending}>
        <CheckIcon data-icon="inline-start" />
        {isPending ? "Saving..." : loan ? "Update loan" : "Save loan"}
      </Button>
    </form>
  );
}

export function LoanFormContainer({
  accounts,
  loan,
}: {
  accounts: Account[];
  loan?: Loan;
}) {
  const action = loan ? updateLoanAction : createLoanAction;
  const { formRef, isPending, state, submitFormData } = useServerActionForm(
    action,
    {
      actionName: loan ? "updateLoanAction" : "createLoanAction",
      invalidateKeys: [["loans"], ["insights"]],
      store: "loans",
    },
  );
  useActionInvalidation(state, [["loans"], ["insights"]]);

  return (
    <LoanForm
      accounts={accounts}
      loan={loan}
      formRef={formRef}
      isPending={isPending}
      state={state}
      submitFormData={submitFormData}
    />
  );
}
