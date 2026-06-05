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
  LOAN_PAYMENT_TYPES,
  LOAN_PAYMENT_TYPE_LABELS,
} from "@/features/loans/domain/constants";
import {
  loanPaymentFormSchema,
  type LoanPaymentFormValues,
} from "@/features/loans/domain/loan.schema";
import { recordLoanPaymentAction } from "@/features/loans/server/actions";
import { useServerActionForm } from "@/lib/actions/use-server-action-form";
import { useActionInvalidation } from "@/lib/actions/use-action-invalidation";

import type { Category } from "@/features/categories/domain/types";
import type { Loan, LoanPaymentAccount } from "@/features/loans/domain/types";
import type { ActionState } from "@/lib/actions/state";
import type { RefObject } from "react";

type LoanPaymentFormProps = {
  accounts: LoanPaymentAccount[];
  categories: Category[];
  formRef: RefObject<HTMLFormElement | null>;
  isPending: boolean;
  loan: Loan;
  state: ActionState;
  submitFormData: () => void;
};

export function LoanPaymentForm({
  accounts,
  categories,
  formRef,
  isPending,
  loan,
  state,
  submitFormData,
}: LoanPaymentFormProps) {
  const {
    formState: { errors },
    handleSubmit,
    register,
  } = useForm<LoanPaymentFormValues>({
    resolver: zodResolver(loanPaymentFormSchema, undefined, { raw: true }),
    defaultValues: {
      account_id: loan.account_id ?? accounts[0]?.id ?? "",
      category_id: "",
      extra_amount: "0",
      interest_amount: "0",
      note: "",
      payment_date: loan.next_emi_date,
      payment_type: "emi",
      principal_amount: String(
        Math.min(loan.emi_amount, loan.outstanding_amount),
      ),
      total_amount: String(loan.emi_amount),
    },
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(submitFormData)}
      ref={formRef}
    >
      <input name="loanId" type="hidden" value={loan.id} />
      <FormField
        error={errors.payment_type?.message ?? state.fieldErrors?.payment_type}
        htmlFor="payment_type"
        label="Payment type"
      >
        <Select id="payment_type" {...register("payment_type")}>
          {LOAN_PAYMENT_TYPES.map((type) => (
            <option key={type} value={type}>
              {LOAN_PAYMENT_TYPE_LABELS[type]}
            </option>
          ))}
        </Select>
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          error={errors.account_id?.message ?? state.fieldErrors?.account_id}
          htmlFor="payment_account_id"
          label="Account"
        >
          <Select id="payment_account_id" {...register("account_id")}>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField htmlFor="payment_category_id" label="Category">
          <Select id="payment_category_id" {...register("category_id")}>
            <option value="">No category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </FormField>
      </div>
      <FormField
        error={errors.payment_date?.message ?? state.fieldErrors?.payment_date}
        htmlFor="payment_date"
        label="Date"
      >
        <Input id="payment_date" type="date" {...register("payment_date")} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          error={
            errors.total_amount?.message ?? state.fieldErrors?.total_amount
          }
          htmlFor="total_amount"
          label="Total"
        >
          <Input
            id="total_amount"
            inputMode="decimal"
            {...register("total_amount")}
          />
        </FormField>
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
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          error={
            errors.interest_amount?.message ??
            state.fieldErrors?.interest_amount
          }
          htmlFor="interest_amount"
          label="Interest"
        >
          <Input
            id="interest_amount"
            inputMode="decimal"
            {...register("interest_amount")}
          />
        </FormField>
        <FormField
          error={
            errors.extra_amount?.message ?? state.fieldErrors?.extra_amount
          }
          htmlFor="extra_amount"
          label="Extra"
        >
          <Input
            id="extra_amount"
            inputMode="decimal"
            {...register("extra_amount")}
          />
        </FormField>
      </div>
      <FormField htmlFor="payment_note" label="Note">
        <Textarea
          id="payment_note"
          placeholder="Optional"
          {...register("note")}
        />
      </FormField>
      <ActionStatus state={state} />
      <Button className="h-11 w-full" disabled={isPending}>
        <CheckIcon data-icon="inline-start" />
        {isPending ? "Saving..." : "Record payment"}
      </Button>
    </form>
  );
}

export function LoanPaymentFormContainer({
  accounts,
  categories,
  loan,
}: {
  accounts: LoanPaymentAccount[];
  categories: Category[];
  loan: Loan;
}) {
  const { formRef, isPending, state, submitFormData } = useServerActionForm(
    recordLoanPaymentAction,
    {
      actionName: "recordLoanPaymentAction",
      invalidateKeys: [["accounts"], ["loans"], ["transactions"]],
      store: "loan_payments",
    },
  );
  useActionInvalidation(state, [["accounts"], ["loans"], ["transactions"]]);

  return (
    <LoanPaymentForm
      accounts={accounts}
      categories={categories}
      formRef={formRef}
      isPending={isPending}
      loan={loan}
      state={state}
      submitFormData={submitFormData}
    />
  );
}
