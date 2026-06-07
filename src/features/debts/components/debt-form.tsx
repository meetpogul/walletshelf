"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { ActionStatus } from "@/components/ui/action-status";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  DEBT_INTEREST_MODES,
  DEBT_REPAYMENT_FREQUENCIES,
  DEBT_TYPES,
  DEBT_TYPE_LABELS,
} from "@/features/debts/domain/constants";
import {
  debtFormSchema,
  type DebtFormValues,
} from "@/features/debts/domain/debt.schema";
import {
  createDebtAction,
  updateDebtAction,
} from "@/features/debts/server/actions";
import { todayInputValue } from "@/features/transactions/domain/format";
import { useActionInvalidation } from "@/lib/actions/use-action-invalidation";
import { useServerActionForm } from "@/lib/actions/use-server-action-form";

import type { Account } from "@/features/accounts/domain/types";
import type { Debt } from "@/features/debts/domain/types";
import type { ActionState } from "@/lib/actions/state";
import type { RefObject } from "react";

type DebtFormProps = {
  accounts: Account[];
  debt?: Debt;
  formRef: RefObject<HTMLFormElement | null>;
  isPending: boolean;
  state: ActionState;
  submitFormData: () => void;
};

export function DebtForm({
  accounts,
  debt,
  formRef,
  isPending,
  state,
  submitFormData,
}: DebtFormProps) {
  const [advancedOpen, setAdvancedOpen] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.sessionStorage.getItem("finance-debt-advanced") === "open";
  });
  const {
    control,
    formState: { errors },
    handleSubmit,
    register,
  } = useForm<DebtFormValues>({
    resolver: zodResolver(debtFormSchema, undefined, { raw: true }),
    defaultValues: {
      account_id:
        debt?.account_id ??
        accounts.find((account) => account.is_default)?.id ??
        accounts[0]?.id ??
        "",
      amount: debt ? String(Math.abs(debt.net_balance || debt.amount)) : "",
      due_date: debt?.due_date ?? "",
      has_interest: debt?.has_interest ?? false,
      interest_mode: debt?.interest_mode ?? "simple",
      interest_rate: debt?.interest_rate ? String(debt.interest_rate) : "",
      is_settled: debt?.is_settled ?? false,
      note: debt?.note ?? "",
      opening_date: debt?.opening_date ?? todayInputValue(),
      person_name: debt?.person_name ?? "",
      repayment_amount: debt?.repayment_amount
        ? String(debt.repayment_amount)
        : "",
      repayment_enabled: debt?.repayment_enabled ?? false,
      repayment_frequency: debt?.repayment_frequency ?? "monthly",
      repayment_interval_days: debt?.repayment_interval_days
        ? String(debt.repayment_interval_days)
        : "",
      repayment_start_date: debt?.repayment_start_date ?? "",
      type: debt?.type ?? "they_owe",
    },
  });
  const repaymentEnabled = useWatch({
    control,
    name: "repayment_enabled",
  });
  const repaymentFrequency = useWatch({
    control,
    name: "repayment_frequency",
  });
  const hasInterest = useWatch({ control, name: "has_interest" });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(submitFormData)}
      ref={formRef}
    >
      {debt ? <input name="id" type="hidden" value={debt.id} /> : null}
      <input name="is_settled" type="hidden" value="false" />
      <FormField
        error={errors.person_name?.message ?? state.fieldErrors?.person_name}
        htmlFor="person_name"
        label="Person"
      >
        <Input
          id="person_name"
          placeholder="Person name"
          {...register("person_name")}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          error={errors.type?.message ?? state.fieldErrors?.type}
          htmlFor="debt_type"
          label="Opening direction"
        >
          <Select id="debt_type" {...register("type")}>
            {DEBT_TYPES.map((type) => (
              <option key={type} value={type}>
                {DEBT_TYPE_LABELS[type]}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          error={errors.amount?.message ?? state.fieldErrors?.amount}
          htmlFor="debt_amount"
          label="Amount (INR)"
        >
          <Input
            readOnly={Boolean(debt)}
            id="debt_amount"
            inputMode="decimal"
            {...register("amount")}
          />
        </FormField>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          error={
            errors.opening_date?.message ?? state.fieldErrors?.opening_date
          }
          htmlFor="debt_opening_date"
          label="Date"
        >
          <Input
            readOnly={Boolean(debt)}
            id="debt_opening_date"
            type="date"
            {...register("opening_date")}
          />
        </FormField>
        <FormField
          error={errors.account_id?.message ?? state.fieldErrors?.account_id}
          htmlFor="debt_account_id"
          label="Account"
        >
          <Select id="debt_account_id" {...register("account_id")}>
            <option value="">Choose account</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </Select>
        </FormField>
      </div>
      <FormField htmlFor="debt_note" label="Note">
        <Textarea id="debt_note" placeholder="Optional" {...register("note")} />
      </FormField>
      <details
        className="border-border rounded-lg border"
        open={advancedOpen}
        onToggle={(event) => {
          const open = event.currentTarget.open;
          setAdvancedOpen(open);
          window.sessionStorage.setItem(
            "finance-debt-advanced",
            open ? "open" : "closed",
          );
        }}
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
              {...register("repayment_enabled")}
            />
            Schedule repayments
          </label>
          {repaymentEnabled ? (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  error={
                    errors.repayment_frequency?.message ??
                    state.fieldErrors?.repayment_frequency
                  }
                  htmlFor="repayment_frequency"
                  label="Frequency"
                >
                  <Select
                    id="repayment_frequency"
                    {...register("repayment_frequency")}
                  >
                    {DEBT_REPAYMENT_FREQUENCIES.map((frequency) => (
                      <option key={frequency} value={frequency}>
                        {frequency === "weekly"
                          ? "Weekly"
                          : frequency === "monthly"
                            ? "Monthly"
                            : "Custom"}
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormField
                  error={
                    errors.repayment_amount?.message ??
                    state.fieldErrors?.repayment_amount
                  }
                  htmlFor="repayment_amount"
                  label="Repayment amount"
                >
                  <Input
                    id="repayment_amount"
                    inputMode="decimal"
                    {...register("repayment_amount")}
                  />
                </FormField>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  error={
                    errors.repayment_start_date?.message ??
                    state.fieldErrors?.repayment_start_date
                  }
                  htmlFor="repayment_start_date"
                  label="First repayment"
                >
                  <Input
                    id="repayment_start_date"
                    type="date"
                    {...register("repayment_start_date")}
                  />
                </FormField>
                {repaymentFrequency === "custom" ? (
                  <FormField
                    error={
                      errors.repayment_interval_days?.message ??
                      state.fieldErrors?.repayment_interval_days
                    }
                    htmlFor="repayment_interval_days"
                    label="Every (days)"
                  >
                    <Input
                      id="repayment_interval_days"
                      inputMode="numeric"
                      {...register("repayment_interval_days")}
                    />
                  </FormField>
                ) : null}
              </div>
            </>
          ) : null}
          <label className="flex items-center gap-2 text-sm">
            <input
              className="border-input size-4 rounded"
              type="checkbox"
              {...register("has_interest")}
            />
            Charge or track interest
          </label>
          {hasInterest ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                error={
                  errors.interest_rate?.message ??
                  state.fieldErrors?.interest_rate
                }
                htmlFor="debt_interest_rate"
                label="Interest %"
              >
                <Input
                  id="debt_interest_rate"
                  inputMode="decimal"
                  {...register("interest_rate")}
                />
              </FormField>
              <FormField htmlFor="debt_interest_mode" label="Interest mode">
                <Select id="debt_interest_mode" {...register("interest_mode")}>
                  {DEBT_INTEREST_MODES.map((mode) => (
                    <option key={mode} value={mode}>
                      {mode === "simple" ? "Simple" : "Compounding"}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>
          ) : null}
          <FormField htmlFor="debt_due_date" label="Reference due date">
            <Input id="debt_due_date" type="date" {...register("due_date")} />
          </FormField>
        </div>
      </details>
      <ActionStatus state={state} />
      <Button disabled={isPending || accounts.length === 0}>
        <CheckIcon data-icon="inline-start" />
        {isPending ? "Saving..." : debt ? "Update debt" : "Create debt account"}
      </Button>
    </form>
  );
}

export function DebtFormContainer({
  accounts,
  debt,
}: {
  accounts: Account[];
  debt?: Debt;
}) {
  const action = debt ? updateDebtAction : createDebtAction;
  const { formRef, isPending, state, submitFormData } = useServerActionForm(
    action,
    {
      actionName: debt ? "updateDebtAction" : "createDebtAction",
      invalidateKeys: [
        ["accounts"],
        ["debts"],
        ["schedules"],
        ["transactions"],
      ],
      store: "debts",
    },
  );
  useActionInvalidation(state, [
    ["accounts"],
    ["debts"],
    ["schedules"],
    ["transactions"],
  ]);

  return (
    <DebtForm
      accounts={accounts}
      debt={debt}
      formRef={formRef}
      isPending={isPending}
      state={state}
      submitFormData={submitFormData}
    />
  );
}
