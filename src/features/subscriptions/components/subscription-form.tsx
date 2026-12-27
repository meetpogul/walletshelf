"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon } from "lucide-react";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { ActionStatus } from "@/components/ui/action-status";
import { Button } from "@/components/ui/button";
import { FormDateInput } from "@/components/ui/form-date-input";
import { FormField } from "@/components/ui/form-field";
import { FormFooter, useFormSteps } from "@/components/ui/form-steps";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  BILLING_CYCLES,
  BILLING_CYCLE_LABELS,
} from "@/features/subscriptions/domain/constants";
import {
  subscriptionFormSchema,
  type SubscriptionFormValues,
} from "@/features/subscriptions/domain/subscription.schema";
import {
  createSubscriptionAction,
  updateSubscriptionAction,
} from "@/features/subscriptions/server/actions";
import { todayInputValue } from "@/features/transactions/domain/format";
import { useActionInvalidation } from "@/lib/actions/use-action-invalidation";
import { useServerActionForm } from "@/lib/actions/use-server-action-form";

import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";
import type { ActionState } from "@/lib/actions/state";
import type { Subscription } from "@/features/subscriptions/domain/types";
import type { RefObject } from "react";
import { SubscriptionAdvancedOptions } from "./subscription-advanced-options";

// Field names on each screen of a small display.
const STEP_FIELDS = [
  [
    "name",
    "amount",
    "billing_cycle",
    "custom_interval_days",
    "next_renewal_date",
    "account_id",
  ],
];
const ADVANCED_FIELDS = [
  "auto_debit",
  "ledger_action",
  "category_id",
  "trial_end_date",
  "reminder_days",
  "is_foreign",
  "foreign_currency",
  "foreign_amount",
  "last_used_date",
  "url",
  "notes",
  "is_active",
];

type SubscriptionFormProps = {
  accounts: Account[];
  categories: Category[];
  formRef: RefObject<HTMLFormElement | null>;
  isPending: boolean;
  state: ActionState;
  subscription?: Subscription;
  submitFormData: () => void;
};

export function SubscriptionForm({
  accounts,
  categories,
  formRef,
  isPending,
  state,
  subscription,
  submitFormData,
}: SubscriptionFormProps) {
  const [advancedOpen, setAdvancedOpen] = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      window.sessionStorage.getItem("finance-subscription-advanced") === "open"
    );
  });
  const {
    control,
    formState: { errors },
    handleSubmit,
    register,
    trigger,
    setValue,
  } = useForm<SubscriptionFormValues>({
    resolver: zodResolver(subscriptionFormSchema, undefined, { raw: true }),
    defaultValues: {
      account_id:
        subscription?.account_id ??
        accounts.find((account) => account.is_default)?.id ??
        accounts[0]?.id ??
        "",
      amount: subscription ? String(subscription.amount) : "",
      auto_debit: subscription?.auto_debit ?? false,
      billing_cycle: subscription?.billing_cycle ?? "monthly",
      category_id: subscription?.category_id ?? "",
      custom_interval_days: subscription?.custom_interval_days
        ? String(subscription.custom_interval_days)
        : "",
      foreign_amount: subscription?.foreign_amount
        ? String(subscription.foreign_amount)
        : "",
      foreign_currency: subscription?.foreign_currency ?? "USD",
      is_active: subscription?.is_active ?? true,
      is_foreign: Boolean(subscription?.foreign_currency),
      last_used_date: subscription?.last_used_date ?? "",
      ledger_action: subscription?.ledger_action ?? "manual_approval",
      name: subscription?.name ?? "",
      next_renewal_date: subscription?.next_renewal_date ?? todayInputValue(),
      notes: subscription?.notes ?? "",
      reminder_days: subscription ? String(subscription.reminder_days) : "3",
      trial_end_date: subscription?.trial_end_date ?? "",
      url: subscription?.url ?? "",
    },
  });
  const billingCycle = useWatch({ control, name: "billing_cycle" });
  const isForeign = useWatch({ control, name: "is_foreign" });

  const steps = useFormSteps({
    fields: STEP_FIELDS,
    advanced: ADVANCED_FIELDS,
    errors: Object.keys({ ...state.fieldErrors, ...errors }),
    validate: (names) => trigger(names as (keyof SubscriptionFormValues)[]),
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(submitFormData)}
      noValidate
      ref={formRef}
    >
      {subscription ? (
        <input name="id" type="hidden" value={subscription.id} />
      ) : null}
      <div className={steps.panel(0)}>
        <FormField
          error={errors.name?.message ?? state.fieldErrors?.name}
          htmlFor="subscription_name"
          label="Subscription name"
        >
          <Input
            id="subscription_name"
            placeholder="Netflix"
            {...register("name")}
          />
        </FormField>
        <div className="grid gap-3 min-[360px]:grid-cols-2">
          <FormField
            error={errors.amount?.message ?? state.fieldErrors?.amount}
            htmlFor="subscription_amount"
            label="Amount (INR)"
          >
            <Input
              id="subscription_amount"
              inputMode="decimal"
              {...register("amount")}
            />
          </FormField>
          <FormField
            error={
              errors.billing_cycle?.message ?? state.fieldErrors?.billing_cycle
            }
            htmlFor="billing_cycle"
            label="Billing frequency"
          >
            <Select id="billing_cycle" {...register("billing_cycle")}>
              {BILLING_CYCLES.map((cycle) => (
                <option key={cycle} value={cycle}>
                  {BILLING_CYCLE_LABELS[cycle]}
                </option>
              ))}
            </Select>
          </FormField>
        </div>
        {billingCycle === "custom" ? (
          <FormField
            error={
              errors.custom_interval_days?.message ??
              state.fieldErrors?.custom_interval_days
            }
            htmlFor="subscription_interval"
            label="Repeat every (days)"
          >
            <Input
              id="subscription_interval"
              inputMode="numeric"
              {...register("custom_interval_days")}
            />
          </FormField>
        ) : null}
        <div className="grid gap-3 min-[360px]:grid-cols-2">
          <FormField
            error={
              errors.next_renewal_date?.message ??
              state.fieldErrors?.next_renewal_date
            }
            htmlFor="next_renewal_date"
            label="Next billing date"
          >
            <FormDateInput
              control={control}
              name="next_renewal_date"
              id="next_renewal_date"
            />
          </FormField>
          <FormField
            error={errors.account_id?.message ?? state.fieldErrors?.account_id}
            htmlFor="subscription_account_id"
            label="Payment account"
          >
            <Select id="subscription_account_id" {...register("account_id")}>
              <option value="">Choose account</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </Select>
          </FormField>
        </div>
      </div>
      <SubscriptionAdvancedOptions
        categories={categories}
        control={control}
        errors={errors}
        isForeign={Boolean(isForeign)}
        onOpenChange={(open) => {
          setAdvancedOpen(open);
          window.sessionStorage.setItem(
            "finance-subscription-advanced",
            open ? "open" : "closed",
          );
        }}
        open={advancedOpen}
        register={register}
        setValue={setValue}
        state={state}
        steps={steps}
      >
        <div className="grid gap-3 min-[360px]:grid-cols-2">
          <label className="border-border flex min-h-11 items-center gap-2 rounded-md border px-3 text-sm">
            <input
              className="border-input size-4 rounded"
              type="checkbox"
              {...register("auto_debit")}
            />
            Auto-debit by provider
          </label>
          <FormField htmlFor="subscription_ledger_action" label="When billed">
            <Select
              id="subscription_ledger_action"
              {...register("ledger_action")}
            >
              <option value="manual_approval">Ask before posting</option>
              {!isForeign ? (
                <option value="auto_post">Post automatically</option>
              ) : null}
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
      </SubscriptionAdvancedOptions>
      <FormFooter steps={steps} status={<ActionStatus state={state} />}>
        <Button disabled={isPending || accounts.length === 0}>
          <CheckIcon data-icon="inline-start" />
          {isPending
            ? "Saving..."
            : subscription
              ? "Update subscription"
              : "Save subscription"}
        </Button>
      </FormFooter>
    </form>
  );
}

export function SubscriptionFormContainer({
  accounts,
  categories,
  subscription,
}: {
  accounts: Account[];
  categories: Category[];
  subscription?: Subscription;
}) {
  const action = subscription
    ? updateSubscriptionAction
    : createSubscriptionAction;
  const { formRef, isPending, state, submitFormData } = useServerActionForm(
    action,
    {
      actionName: subscription
        ? "updateSubscriptionAction"
        : "createSubscriptionAction",
      invalidateKeys: [["subscriptions"], ["schedules"], ["scheduled-events"]],
      store: "subscriptions",
    },
  );
  useActionInvalidation(state, [
    ["subscriptions"],
    ["schedules"],
    ["scheduled-events"],
  ]);

  return (
    <SubscriptionForm
      accounts={accounts}
      categories={categories}
      formRef={formRef}
      isPending={isPending}
      state={state}
      subscription={subscription}
      submitFormData={submitFormData}
    />
  );
}
