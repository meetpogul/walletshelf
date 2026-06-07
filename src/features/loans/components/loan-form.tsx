"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { ActionStatus } from "@/components/ui/action-status";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { calculateLoanEmi } from "@/features/loans/domain/amortization";
import {
  LOAN_KINDS,
  LOAN_KIND_LABELS,
} from "@/features/loans/domain/constants";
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
    setValue,
  } = useForm<LoanFormValues>({
    resolver: zodResolver(loanFormSchema, undefined, { raw: true }),
    defaultValues: {
      account_id:
        loan?.account_id ??
        accounts.find((account) => account.is_default)?.id ??
        accounts[0]?.id ??
        "",
      emi_amount: loan ? String(loan.emi_amount) : "",
      emi_day: loan ? String(loan.emi_day) : "1",
      emi_reminder_days: loan ? String(loan.emi_reminder_days) : "2",
      end_date: loan?.end_date ?? today,
      informal_mode: loan?.informal_mode ?? "",
      interest_rate: loan ? String(loan.interest_rate) : "",
      interest_type: loan?.interest_type ?? "reducing",
      is_active: loan?.is_active ?? true,
      ledger_action: loan?.ledger_action ?? "manual_approval",
      lender_name: loan?.lender_name ?? "",
      loan_kind: loan?.loan_kind ?? "bank",
      loan_type: loan?.loan_type ?? "personal",
      low_balance_threshold: loan?.low_balance_threshold
        ? String(loan.low_balance_threshold)
        : "",
      name: loan?.name ?? "",
      next_emi_date: loan?.next_emi_date ?? today,
      notes: loan?.notes ?? "",
      outstanding_amount: loan ? String(loan.outstanding_amount) : "",
      penalty_amount: loan?.penalty_amount ? String(loan.penalty_amount) : "",
      penalty_type: loan?.penalty_type ?? "flat_fee",
      principal_amount: loan ? String(loan.principal_amount) : "",
      start_date: loan?.start_date ?? today,
      tenure_months: loan ? String(loan.tenure_months) : "",
    },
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

    if (emi !== null) {
      setValue("emi_amount", String(emi), { shouldValidate: true });
    }

    if (loanKind === "informal" && informalMode === "no_interest") {
      setValue("interest_rate", "0", { shouldValidate: true });
    }
  }, [
    informalMode,
    interestRate,
    interestType,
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

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(submitFormData)}
      ref={formRef}
    >
      {loan ? <input name="id" type="hidden" value={loan.id} /> : null}
      <input type="hidden" {...register("emi_day")} />
      <input type="hidden" {...register("end_date")} />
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
      <div className="grid gap-4 sm:grid-cols-2">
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
              errors.interest_rate?.message ?? state.fieldErrors?.interest_rate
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
      <div className="grid gap-4 sm:grid-cols-2">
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
        EMI is calculated from principal, rate, tenure, and interest method. You
        can override it.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          error={errors.start_date?.message ?? state.fieldErrors?.start_date}
          htmlFor="loan_start_date"
          label="Start date"
        >
          <Input id="loan_start_date" type="date" {...register("start_date")} />
        </FormField>
        <FormField
          error={
            errors.next_emi_date?.message ?? state.fieldErrors?.next_emi_date
          }
          htmlFor="next_emi_date"
          label="First EMI due"
        >
          <Input
            id="next_emi_date"
            type="date"
            {...register("next_emi_date")}
          />
        </FormField>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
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
      />
      <label className="flex items-center gap-2 text-sm">
        <input
          className="border-input size-4 rounded"
          type="checkbox"
          {...register("is_active")}
        />
        Active
      </label>
      <ActionStatus state={state} />
      <Button
        className="h-11 w-full"
        disabled={isPending || accounts.length === 0}
      >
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

function parseAmount(value: unknown) {
  const parsed = Number(String(value ?? "").replace(/,/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
}

function addMonthsClamped(dateKey: string, months: number) {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  const originalDay = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0),
  ).getUTCDate();
  date.setUTCDate(Math.min(originalDay, lastDay));
  return date.toISOString().slice(0, 10);
}
