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
import { useServerActionForm } from "@/lib/actions/use-server-action-form";
import { useActionInvalidation } from "@/lib/actions/use-action-invalidation";

import type { Debt } from "@/features/debts/domain/types";
import type { ActionState } from "@/lib/actions/state";
import type { RefObject } from "react";

type DebtFormProps = {
  debt?: Debt;
  formRef: RefObject<HTMLFormElement | null>;
  isPending: boolean;
  state: ActionState;
  submitFormData: () => void;
};

export function DebtForm({
  debt,
  formRef,
  isPending,
  state,
  submitFormData,
}: DebtFormProps) {
  const {
    formState: { errors },
    handleSubmit,
    register,
  } = useForm<DebtFormValues>({
    resolver: zodResolver(debtFormSchema, undefined, { raw: true }),
    defaultValues: {
      amount: debt ? String(debt.amount) : "",
      due_date: debt?.due_date ?? "",
      is_settled: debt?.is_settled ?? false,
      note: debt?.note ?? "",
      person_name: debt?.person_name ?? "",
      type: debt?.type ?? "i_owe",
    },
  });

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(submitFormData)}
      ref={formRef}
    >
      {debt ? <input name="id" type="hidden" value={debt.id} /> : null}
      <FormField
        error={errors.person_name?.message ?? state.fieldErrors?.person_name}
        htmlFor="person_name"
        label="Who"
      >
        <Input
          id="person_name"
          placeholder="Person name"
          {...register("person_name")}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          error={errors.amount?.message ?? state.fieldErrors?.amount}
          htmlFor="debt_amount"
          label="Amount"
        >
          <Input id="debt_amount" inputMode="decimal" {...register("amount")} />
        </FormField>
        <FormField
          error={errors.type?.message ?? state.fieldErrors?.type}
          htmlFor="debt_type"
          label="Type"
        >
          <Select id="debt_type" {...register("type")}>
            {DEBT_TYPES.map((type) => (
              <option key={type} value={type}>
                {DEBT_TYPE_LABELS[type]}
              </option>
            ))}
          </Select>
        </FormField>
      </div>
      <FormField
        error={errors.due_date?.message ?? state.fieldErrors?.due_date}
        htmlFor="debt_due_date"
        label="Due date"
      >
        <Input id="debt_due_date" type="date" {...register("due_date")} />
      </FormField>
      <FormField htmlFor="debt_note" label="Note">
        <Textarea id="debt_note" placeholder="Optional" {...register("note")} />
      </FormField>
      <label className="flex items-center gap-2 text-sm">
        <input
          className="border-input size-4 rounded"
          type="checkbox"
          {...register("is_settled")}
        />
        Settled
      </label>
      <ActionStatus state={state} />
      <Button disabled={isPending}>
        <CheckIcon data-icon="inline-start" />
        {isPending ? "Saving..." : debt ? "Update debt" : "Save debt"}
      </Button>
    </form>
  );
}

export function DebtFormContainer({ debt }: { debt?: Debt }) {
  const action = debt ? updateDebtAction : createDebtAction;
  const { formRef, isPending, state, submitFormData } = useServerActionForm(
    action,
    {
      actionName: debt ? "updateDebtAction" : "createDebtAction",
      invalidateKeys: [["debts"], ["insights"]],
      store: "debts",
    },
  );
  useActionInvalidation(state, [["debts"], ["insights"]]);

  return (
    <DebtForm
      debt={debt}
      formRef={formRef}
      isPending={isPending}
      state={state}
      submitFormData={submitFormData}
    />
  );
}
