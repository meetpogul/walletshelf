"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { LoadedValues } from "@/components/ui/loaded-values";
import { Select } from "@/components/ui/select";
import { ActionStatus } from "@/components/ui/action-status";
import {
  createAccountAction,
  updateAccountAction,
} from "@/features/accounts/server/actions";
import {
  accountFormSchema,
  type AccountFormValues,
} from "@/features/accounts/domain/account.schema";
import { DEFAULT_ACCOUNT_TYPE } from "@/features/accounts/domain/constants";
import { useServerActionForm } from "@/lib/actions/use-server-action-form";
import { useActionInvalidation } from "@/lib/actions/use-action-invalidation";

import type { Account } from "@/features/accounts/domain/types";

import type { RefObject } from "react";
import type { ActionState } from "@/lib/actions/state";

type AccountFormProps = {
  account?: Account;
  formRef: RefObject<HTMLFormElement | null>;
  isPending: boolean;
  state: ActionState;
  submitFormData: () => void;
};

export function AccountForm({
  account,
  formRef,
  isPending,
  state,
  submitFormData,
}: AccountFormProps) {
  // A card's stored balance is below zero while money is owed on it.
  const shownBalance =
    account?.type === "credit_card"
      ? 0 - (account.balance ?? 0)
      : (account?.balance ?? 0);
  const {
    control,
    formState: { errors },
    handleSubmit,
    register,
  } = useForm<AccountFormValues>({
    resolver: zodResolver(accountFormSchema, undefined, { raw: true }),
    defaultValues: {
      name: account?.name ?? "",
      type: account?.type ?? DEFAULT_ACCOUNT_TYPE,
      balance: String(shownBalance),
    },
  });
  const owed = useWatch({ control, name: "type" }) === "credit_card";

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(submitFormData)}
      ref={formRef}
    >
      {account ? (
        <>
          <input name="id" type="hidden" value={account.id} />
          <LoadedValues
            values={{ balance: shownBalance, type: account.type }}
          />
        </>
      ) : null}
      <FormField
        error={errors.name?.message ?? state.fieldErrors?.name}
        htmlFor="name"
        label="Name"
      >
        <Input
          id="name"
          placeholder="SBI Savings"
          aria-invalid={!!(errors.name ?? state.fieldErrors?.name)}
          {...register("name")}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          error={errors.type?.message ?? state.fieldErrors?.type}
          htmlFor="type"
          label="Type"
        >
          <Select
            id="type"
            aria-invalid={!!(errors.type ?? state.fieldErrors?.type)}
            {...register("type")}
          >
            <option value="cash">Cash</option>
            <option value="bank">Bank</option>
            <option value="credit_card">Credit card</option>
            <option value="upi">UPI</option>
            <option value="wallet">Wallet</option>
            <option value="other">Other</option>
          </Select>
        </FormField>
        <FormField
          error={errors.balance?.message ?? state.fieldErrors?.balance}
          htmlFor="balance"
          label={owed ? "Amount owed" : "Balance"}
        >
          <Input
            id="balance"
            inputMode="decimal"
            placeholder="0"
            aria-invalid={!!(errors.balance ?? state.fieldErrors?.balance)}
            // Changed only by checking it, which records the difference.
            readOnly={Boolean(account)}
            className={account ? "bg-muted text-muted-foreground" : undefined}
            {...register("balance")}
          />
        </FormField>
      </div>
      {account ? (
        <p className="text-muted-foreground -mt-2 text-xs">
          To correct this, use Check balance on the account. It keeps a record
          of the difference.
        </p>
      ) : owed ? (
        <p className="text-muted-foreground -mt-2 text-xs">
          What you owe on the card now. It is taken off your total.
        </p>
      ) : null}
      <ActionStatus state={state} />
      <Button disabled={isPending}>
        <CheckIcon data-icon="inline-start" />
        {isPending ? "Saving..." : account ? "Update account" : "Save account"}
      </Button>
    </form>
  );
}

export function AccountFormContainer({ account }: { account?: Account }) {
  const action = account ? updateAccountAction : createAccountAction;
  const { formRef, isPending, state, submitFormData } = useServerActionForm(
    action,
    {
      actionName: account ? "updateAccountAction" : "createAccountAction",
      invalidateKeys: [["accounts"], ["dashboard"]],
      store: "accounts",
    },
  );
  useActionInvalidation(state, [["accounts"], ["dashboard"]]);

  return (
    <AccountForm
      account={account}
      formRef={formRef}
      isPending={isPending}
      state={state}
      submitFormData={submitFormData}
    />
  );
}
