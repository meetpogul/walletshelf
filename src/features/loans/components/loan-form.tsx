"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { ActionStatus } from "@/components/ui/action-status";
import { Button } from "@/components/ui/button";
import { FormDateInput } from "@/components/ui/form-date-input";
import { FormField } from "@/components/ui/form-field";
import { FormFooter, useFormSteps } from "@/components/ui/form-steps";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { calculateLoanEmi } from "@/features/loans/domain/amortization";
import {
  LOAN_KINDS,
  LOAN_KIND_LABELS,
} from "@/features/loans/domain/constants";
import {
  loanFormDefaults,
  parseAmount,
  addMonthsClamped,
} from "@/features/loans/components/loan-form-defaults";
import { EditedLoan, sameTerms } from "@/features/loans/components/edited-loan";
import {
  loanFormSchema,
  type LoanFormValues,
} from "@/features/loans/domain/loan.schema";
import {
  createLoanAction,
  updateLoanAction,
} from "@/features/loans/server/actions";
import { todayInputValue } from "@/features/transactions/domain/format";
import { useActionInvalidation } from "@/lib/actions/use-action-invalidation";
import { useServerActionForm } from "@/lib/actions/use-server-action-form";
import { cn } from "@/lib/utils";
import { LoanAdvancedOptions } from "./loan-advanced-options";

import type { Account } from "@/features/accounts/domain/types";
import type { Loan } from "@/features/loans/domain/types";
import type { ActionState } from "@/lib/actions/state";
import type { RefObject } from "react";

// Field names on each screen of a small display.
const STEP_FIELDS = [
  [
    "name",
    "loan_kind",
    "principal_amount",
    "interest_rate",
    "emi_amount",
    "tenure_months",
  ],
  ["start_date", "next_emi_date", "account_id", "ledger_action", "is_active"],
];
const ADVANCED_FIELDS = [
  "loan_type",
  "interest_type",
  "informal_mode",
  "lender_name",
  "emi_reminder_days",
  "low_balance_threshold",
  "penalty_type",
  "penalty_amount",
  "notes",
  "outstanding_amount",
];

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
  const [advancedOpen, setAdvancedOpen] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.sessionStorage.getItem("finance-loan-advanced") === "open";
  });
  const today = todayInputValue();
  const {
    control,
    formState: { errors },
    handleSubmit,
    register,
    trigger,
    setValue,
  } = useForm<LoanFormValues>({
    resolver: zodResolver(loanFormSchema, undefined, { raw: true }),
    defaultValues: loanFormDefaults(loan, accounts, today),
  });
  const loanKind = useWatch({ control, name: "loan_kind" });
  const informalMode = useWatch({ control, name: "informal_mode" });
  const principal = useWatch({ control, name: "principal_amount" });
  const interestRate = useWatch({ control, name: "interest_rate" });
  const tenure = useWatch({ control, name: "tenure_months" });
  const interestType = useWatch({ control, name: "interest_type" });
  const nextEmiDate = useWatch({ control, name: "next_emi_date" });
  const startDate = useWatch({ control, name: "start_date" });

  useEffect(() => {
    const rate =
      loanKind === "informal" && informalMode === "no_interest"
        ? 0
        : parseAmount(interestRate);
    const emi = calculateLoanEmi({
      annualRate: rate,
      interestType: interestType as "reducing" | "flat",
      principal: parseAmount(principal),
      tenureMonths: Math.trunc(parseAmount(tenure)),
    });

    // Opening an edit form must not recalculate an instalment a payment set.
    const kept = loan && sameTerms(loan, principal, interestRate, tenure);
    if (emi !== null && !kept) {
      setValue("emi_amount", String(emi), { shouldValidate: true });
    }

    if (loanKind === "informal" && informalMode === "no_interest") {
      setValue("interest_rate", "0", { shouldValidate: true });
    }
  }, [
    informalMode,
    interestRate,
    interestType,
    loan,
    loanKind,
    principal,
    setValue,
    tenure,
  ]);

  useEffect(() => {
    const day = Number(nextEmiDate?.slice(8, 10) || "1");
    setValue("emi_day", String(day));

    const months = Math.trunc(parseAmount(tenure));
    if (startDate && months > 0) {
      setValue("end_date", addMonthsClamped(startDate, months));
    }
  }, [nextEmiDate, setValue, startDate, tenure]);

  const steps = useFormSteps({
    fields: STEP_FIELDS,
    advanced: ADVANCED_FIELDS,
    errors: Object.keys({ ...state.fieldErrors, ...errors }),
    validate: (names) => trigger(names as (keyof LoanFormValues)[]),
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(submitFormData)}
      noValidate
      ref={formRef}
    >
      {loan ? <EditedLoan loan={loan} /> : null}
      <input type="hidden" {...register("emi_day")} />
      <input type="hidden" {...register("end_date")} />
      <div className={steps.panel(0)}>
        <FormField
          error={errors.name?.message ?? state.fieldErrors?.name}
          htmlFor="loan_name"
          label="Loan name"
        >
          <Input id="loan_name" placeholder="Home loan" {...register("name")} />
        </FormField>
        <input type="hidden" {...register("loan_kind")} />
        <div className="bg-muted grid grid-cols-2 rounded-lg border p-1">
          {LOAN_KINDS.map((kind) => (
            <button
              className={cn(
                "h-9 rounded-md text-sm font-medium transition-colors",
                loanKind === kind
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
              key={kind}
              onClick={() =>
                setValue("loan_kind", kind, {
                  shouldDirty: true,
                  shouldValidate: true,
                })
              }
              type="button"
            >
              {LOAN_KIND_LABELS[kind]}
            </button>
          ))}
        </div>
        <div className="grid gap-3 min-[360px]:grid-cols-2">
          <FormField
            error={
              errors.principal_amount?.message ??
              state.fieldErrors?.principal_amount
            }
            htmlFor="principal_amount"
            label="Principal (INR)"
          >
            <Input
              id="principal_amount"
              inputMode="decimal"
              placeholder="5,00,000"
              {...register("principal_amount")}
            />
          </FormField>
          {loanKind === "informal" && informalMode === "no_interest" ? null : (
            <FormField
              error={
                errors.interest_rate?.message ??
                state.fieldErrors?.interest_rate
              }
              htmlFor="interest_rate"
              label="Interest % p.a."
            >
              <Input
                id="interest_rate"
                inputMode="decimal"
                {...register("interest_rate")}
              />
            </FormField>
          )}
        </div>
        <div className="grid gap-3 min-[360px]:grid-cols-2">
          <FormField
            error={errors.emi_amount?.message ?? state.fieldErrors?.emi_amount}
            htmlFor="emi_amount"
            label="EMI (INR)"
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
            label="Tenure (months)"
          >
            <Input
              id="tenure_months"
              inputMode="numeric"
              {...register("tenure_months")}
            />
          </FormField>
        </div>
        <p className="text-muted-foreground -mt-2 text-xs">
          EMI is calculated from principal, rate, tenure, and interest method.
          You can override it.
        </p>
      </div>
      <div className={steps.panel(1)}>
        <div className="grid gap-3 min-[360px]:grid-cols-2">
          <FormField
            error={errors.start_date?.message ?? state.fieldErrors?.start_date}
            htmlFor="loan_start_date"
            label="Start date"
          >
            <FormDateInput
              control={control}
              name="start_date"
              id="loan_start_date"
            />
          </FormField>
          <FormField
            error={
              errors.next_emi_date?.message ?? state.fieldErrors?.next_emi_date
            }
            htmlFor="next_emi_date"
            label="First EMI due"
          >
            <FormDateInput
              control={control}
              name="next_emi_date"
              id="next_emi_date"
            />
          </FormField>
        </div>
        <div className="grid gap-3 min-[360px]:grid-cols-2">
          <FormField
            error={errors.account_id?.message ?? state.fieldErrors?.account_id}
            htmlFor="account_id"
            label="Payment account"
          >
            <Select id="account_id" {...register("account_id")}>
              <option value="">Choose account</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField htmlFor="loan_ledger_action" label="When EMI is due">
            <Select id="loan_ledger_action" {...register("ledger_action")}>
              <option value="manual_approval">Ask before posting</option>
              <option value="auto_post">Post automatically</option>
            </Select>
          </FormField>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            className="border-input size-4 rounded"
            type="checkbox"
            {...register("is_active")}
          />
          Active
        </label>
      </div>
      <LoanAdvancedOptions
        errors={errors}
        loanKind={loanKind}
        onOpenChange={(open) => {
          setAdvancedOpen(open);
          window.sessionStorage.setItem(
            "finance-loan-advanced",
            open ? "open" : "closed",
          );
        }}
        open={advancedOpen}
        register={register}
        state={state}
        steps={steps}
      />
      <FormFooter steps={steps} status={<ActionStatus state={state} />}>
        <Button
          className="h-11 w-full"
          disabled={isPending || accounts.length === 0}
        >
          <CheckIcon data-icon="inline-start" />
          {isPending ? "Saving..." : loan ? "Update loan" : "Save loan"}
        </Button>
      </FormFooter>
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
      invalidateKeys: [
        ["loans"],
        ["schedules"],
        ["scheduled-events"],
        ["insights"],
      ],
      store: "loans",
    },
  );
  useActionInvalidation(state, [
    ["loans"],
    ["schedules"],
    ["scheduled-events"],
    ["insights"],
  ]);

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
