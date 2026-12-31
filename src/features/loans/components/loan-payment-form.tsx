"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { ActionStatus } from "@/components/ui/action-status";
import { Button } from "@/components/ui/button";
import { FormDateInput } from "@/components/ui/form-date-input";
import { FormField } from "@/components/ui/form-field";
import {
  AdvancedSection,
  FormFooter,
  useFormSteps,
} from "@/components/ui/form-steps";
import { Input } from "@/components/ui/input";
import { todayInputValue } from "@/features/transactions/domain/format";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  LOAN_PAYMENT_TYPES,
  LOAN_PAYMENT_TYPE_LABELS,
} from "@/features/loans/domain/constants";
import { calculateLoanPaymentSplit } from "@/features/loans/domain/amortization";
import {
  loanPaymentFormSchema,
  type LoanPaymentFormValues,
} from "@/features/loans/domain/loan.schema";
import { recordLoanPaymentAction } from "@/features/loans/server/actions";
import { LoanClosureCharges, type ClosureCharge } from "./loan-closure-charges";
import { useServerActionForm } from "@/lib/actions/use-server-action-form";
import { useActionInvalidation } from "@/lib/actions/use-action-invalidation";

import type { Category } from "@/features/categories/domain/types";
import type { Loan, LoanPaymentAccount } from "@/features/loans/domain/types";
import type { ActionState } from "@/lib/actions/state";
import type { RefObject } from "react";

// The amount is enough to record a payment; the split is worked out from it.
const MAIN_FIELDS = [
  "payment_type",
  "prepayment_mode",
  "account_id",
  "payment_date",
  "total_amount",
];
const ADVANCED_FIELDS = [
  "category_id",
  "principal_amount",
  "interest_amount",
  "extra_amount",
  "note",
];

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
  const [charges, setCharges] = useState<ClosureCharge[]>([]);
  const {
    control,
    formState: { errors },
    handleSubmit,
    register,
    setValue,
    trigger,
  } = useForm<LoanPaymentFormValues>({
    resolver: zodResolver(loanPaymentFormSchema, undefined, { raw: true }),
    defaultValues: {
      account_id: loan.account_id ?? accounts[0]?.id ?? "",
      category_id: "",
      charges_json: "[]",
      extra_amount: "0",
      interest_amount: "0",
      note: "",
      // The day it is being paid, which is often not the day it was due.
      payment_date: todayInputValue(),
      payment_type: "emi",
      prepayment_mode: "",
      principal_amount: String(
        Math.min(loan.emi_amount, loan.outstanding_amount),
      ),
      total_amount: String(loan.emi_amount),
    },
  });
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const steps = useFormSteps({
    fields: [MAIN_FIELDS],
    advanced: ADVANCED_FIELDS,
    errors: Object.keys({ ...state.fieldErrors, ...errors }),
    validate: (names) => trigger(names as (keyof LoanPaymentFormValues)[]),
  });
  const paymentType = useWatch({ control, name: "payment_type" });
  const totalAmount = useWatch({ control, name: "total_amount" });
  const chargeTotal = charges.reduce((total, charge) => {
    const amount = Number(charge.amount.replace(/,/g, ""));
    return total + (Number.isFinite(amount) ? amount : 0);
  }, 0);

  useEffect(() => {
    setValue(
      "charges_json",
      JSON.stringify(
        charges
          .map((charge) => ({
            amount: Number(charge.amount.replace(/,/g, "")),
            label: charge.label.trim(),
          }))
          .filter(
            (charge) =>
              charge.label &&
              Number.isFinite(charge.amount) &&
              charge.amount > 0,
          ),
      ),
    );

    if (paymentType === "foreclosure") {
      setValue(
        "total_amount",
        String(Math.round((loan.outstanding_amount + chargeTotal) * 100) / 100),
      );
    }
  }, [chargeTotal, charges, loan.outstanding_amount, paymentType, setValue]);

  useEffect(() => {
    const total = Number(String(totalAmount ?? "").replace(/,/g, ""));
    if (!Number.isFinite(total) || total <= 0) return;

    if (paymentType === "foreclosure") {
      setValue("interest_amount", "0");
      setValue("principal_amount", String(loan.outstanding_amount));
      setValue("extra_amount", "0");
      return;
    }

    const split = calculateLoanPaymentSplit({
      annualRate: loan.interest_rate,
      interestType: loan.interest_type,
      outstanding: loan.outstanding_amount,
      paymentAmount: total,
      principal: loan.principal_amount,
      tenureMonths: loan.tenure_months,
    });
    setValue("interest_amount", String(split.interestAmount));
    setValue("principal_amount", String(split.principalAmount));
    setValue(
      "extra_amount",
      String(Math.max(0, total - split.interestAmount - split.principalAmount)),
    );
  }, [loan, paymentType, setValue, totalAmount]);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(submitFormData)}
      ref={formRef}
    >
      <input name="loanId" type="hidden" value={loan.id} />
      <input type="hidden" {...register("charges_json")} />
      <div className={steps.panel(0)}>
        <FormField
          error={
            errors.payment_type?.message ?? state.fieldErrors?.payment_type
          }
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
        {paymentType === "extra" || paymentType === "foreclosure" ? (
          <FormField
            error={
              errors.prepayment_mode?.message ??
              state.fieldErrors?.prepayment_mode
            }
            htmlFor="prepayment_mode"
            label="Prepayment effect"
          >
            <Select id="prepayment_mode" {...register("prepayment_mode")}>
              <option value="">Choose mode</option>
              <option value="reduce_tenure">Reduce tenure</option>
              <option value="reduce_emi">Reduce EMI</option>
            </Select>
          </FormField>
        ) : (
          <input name="prepayment_mode" type="hidden" value="" />
        )}
        {paymentType === "foreclosure" ? (
          <LoanClosureCharges charges={charges} onChange={setCharges} />
        ) : null}
        <div className="grid gap-3 min-[360px]:grid-cols-2">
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
          <FormField
            error={
              errors.payment_date?.message ?? state.fieldErrors?.payment_date
            }
            htmlFor="payment_date"
            label="Date"
          >
            <FormDateInput
              control={control}
              name="payment_date"
              id="payment_date"
            />
          </FormField>
        </div>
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
      </div>
      <AdvancedSection
        onOpenChange={setAdvancedOpen}
        open={advancedOpen}
        steps={steps}
      >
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
        <div className="grid gap-3 min-[360px]:grid-cols-2">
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
        </div>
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
        <FormField htmlFor="payment_note" label="Note">
          <Textarea
            id="payment_note"
            placeholder="Optional"
            {...register("note")}
          />
        </FormField>
      </AdvancedSection>
      <FormFooter steps={steps} status={<ActionStatus state={state} />}>
        <Button className="h-11 w-full" disabled={isPending}>
          <CheckIcon data-icon="inline-start" />
          {isPending ? "Saving..." : "Record payment"}
        </Button>
      </FormFooter>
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
