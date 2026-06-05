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
import { useServerActionForm } from "@/lib/actions/use-server-action-form";
import { useActionInvalidation } from "@/lib/actions/use-action-invalidation";

import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";
import type { ActionState } from "@/lib/actions/state";
import type { Subscription } from "@/features/subscriptions/domain/types";
import type { RefObject } from "react";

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
  const {
    formState: { errors },
    handleSubmit,
    register,
  } = useForm<SubscriptionFormValues>({
    resolver: zodResolver(subscriptionFormSchema, undefined, { raw: true }),
    defaultValues: {
      account_id: subscription?.account_id ?? "",
      amount: subscription ? String(subscription.amount) : "",
      billing_cycle: subscription?.billing_cycle ?? "monthly",
      category_id: subscription?.category_id ?? "",
      is_active: subscription?.is_active ?? true,
      last_used_date: subscription?.last_used_date ?? "",
      name: subscription?.name ?? "",
      next_renewal_date: subscription?.next_renewal_date ?? "",
      notes: subscription?.notes ?? "",
      reminder_days: subscription ? String(subscription.reminder_days) : "3",
      url: subscription?.url ?? "",
    },
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(submitFormData)}
      ref={formRef}
    >
      {subscription ? (
        <input name="id" type="hidden" value={subscription.id} />
      ) : null}
      <FormField
        error={errors.name?.message ?? state.fieldErrors?.name}
        htmlFor="subscription_name"
        label="Name"
      >
        <Input
          id="subscription_name"
          placeholder="Netflix"
          {...register("name")}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          error={errors.amount?.message ?? state.fieldErrors?.amount}
          htmlFor="subscription_amount"
          label="Amount"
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
          label="Billing"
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
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField htmlFor="subscription_account_id" label="Account">
          <Select id="subscription_account_id" {...register("account_id")}>
            <option value="">No account</option>
            {accounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.name}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField htmlFor="subscription_category_id" label="Category">
          <Select id="subscription_category_id" {...register("category_id")}>
            <option value="">No category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </FormField>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          error={
            errors.next_renewal_date?.message ??
            state.fieldErrors?.next_renewal_date
          }
          htmlFor="next_renewal_date"
          label="Next renewal"
        >
          <Input
            id="next_renewal_date"
            type="date"
            {...register("next_renewal_date")}
          />
        </FormField>
        <FormField
          error={
            errors.last_used_date?.message ?? state.fieldErrors?.last_used_date
          }
          htmlFor="last_used_date"
          label="Last used"
        >
          <Input
            id="last_used_date"
            type="date"
            {...register("last_used_date")}
          />
        </FormField>
      </div>
      <FormField
        error={
          errors.reminder_days?.message ?? state.fieldErrors?.reminder_days
        }
        htmlFor="reminder_days"
        label="Reminder days"
      >
        <Input
          id="reminder_days"
          inputMode="numeric"
          {...register("reminder_days")}
        />
      </FormField>
      <FormField
        error={errors.url?.message ?? state.fieldErrors?.url}
        htmlFor="subscription_url"
        label="URL"
      >
        <Input
          id="subscription_url"
          placeholder="https://..."
          {...register("url")}
        />
      </FormField>
      <FormField htmlFor="subscription_notes" label="Notes">
        <Textarea
          id="subscription_notes"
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
      <Button disabled={isPending}>
        <CheckIcon data-icon="inline-start" />
        {isPending
          ? "Saving..."
          : subscription
            ? "Update subscription"
            : "Save subscription"}
      </Button>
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
      invalidateKeys: [["subscriptions"]],
      store: "subscriptions",
    },
  );
  useActionInvalidation(state, [["subscriptions"]]);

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
