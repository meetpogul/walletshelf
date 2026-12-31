"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon } from "lucide-react";
import { useForm } from "react-hook-form";

import { ActionStatus } from "@/components/ui/action-status";
import { Button } from "@/components/ui/button";
import { FormDateInput } from "@/components/ui/form-date-input";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { LoadedValues } from "@/components/ui/loaded-values";
import {
  goalFormSchema,
  type GoalFormValues,
} from "@/features/goals/domain/goal.schema";
import {
  createGoalAction,
  updateGoalAction,
} from "@/features/goals/server/actions";
import { useServerActionForm } from "@/lib/actions/use-server-action-form";
import { useActionInvalidation } from "@/lib/actions/use-action-invalidation";
import { todayInputValue } from "@/features/transactions/domain/format";

import type { Goal } from "@/features/goals/domain/types";
import type { ActionState } from "@/lib/actions/state";
import type { RefObject } from "react";

type GoalFormProps = {
  goal?: Goal;
  formRef: RefObject<HTMLFormElement | null>;
  isPending: boolean;
  state: ActionState;
  submitFormData: () => void;
};

export function GoalForm({
  goal,
  formRef,
  isPending,
  state,
  submitFormData,
}: GoalFormProps) {
  const {
    control,
    formState: { errors },
    handleSubmit,
    register,
  } = useForm<GoalFormValues>({
    resolver: zodResolver(goalFormSchema, undefined, { raw: true }),
    defaultValues: {
      color: goal?.color ?? "",
      current_amount: goal ? String(goal.current_amount) : "0",
      deadline: goal?.deadline ?? "",
      icon: goal?.icon ?? "",
      is_achieved: goal?.is_achieved ?? false,
      name: goal?.name ?? "",
      target_amount: goal ? String(goal.target_amount) : "",
    },
  });

  const pastDeadline = Boolean(
    goal?.deadline && goal.deadline < todayInputValue(),
  );

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={handleSubmit(submitFormData)}
      ref={formRef}
    >
      {goal ? (
        <>
          <input name="id" type="hidden" value={goal.id} />
          <LoadedValues values={{ current_amount: goal.current_amount }} />
        </>
      ) : null}
      <FormField
        error={errors.name?.message ?? state.fieldErrors?.name}
        htmlFor="goal_name"
        label="Name"
      >
        <Input
          id="goal_name"
          placeholder="Emergency fund"
          {...register("name")}
        />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField
          error={
            errors.target_amount?.message ?? state.fieldErrors?.target_amount
          }
          htmlFor="target_amount"
          label="Target"
        >
          <Input
            id="target_amount"
            inputMode="decimal"
            placeholder="100000"
            {...register("target_amount")}
          />
        </FormField>
        <FormField
          error={
            errors.current_amount?.message ?? state.fieldErrors?.current_amount
          }
          htmlFor="current_amount"
          label="Saved"
        >
          <Input
            id="current_amount"
            inputMode="decimal"
            placeholder="0"
            {...register("current_amount")}
          />
        </FormField>
      </div>
      <FormField
        error={errors.deadline?.message ?? state.fieldErrors?.deadline}
        htmlFor="deadline"
        label="Deadline"
      >
        {/* A goal whose date has already gone by can still be edited. */}
        <FormDateInput
          control={control}
          id="deadline"
          min={pastDeadline ? undefined : todayInputValue()}
          name="deadline"
        />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField htmlFor="goal_icon" label="Icon">
          <Input id="goal_icon" placeholder="Optional" {...register("icon")} />
        </FormField>
        <FormField htmlFor="goal_color" label="Color">
          <Input
            id="goal_color"
            placeholder="Optional"
            {...register("color")}
          />
        </FormField>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          className="border-input size-4 rounded"
          type="checkbox"
          {...register("is_achieved")}
        />
        Achieved
      </label>
      <ActionStatus state={state} />
      <Button className="h-11 w-full" disabled={isPending}>
        <CheckIcon data-icon="inline-start" />
        {isPending ? "Saving..." : goal ? "Update goal" : "Save goal"}
      </Button>
    </form>
  );
}

export function GoalFormContainer({ goal }: { goal?: Goal }) {
  const action = goal ? updateGoalAction : createGoalAction;
  const { formRef, isPending, state, submitFormData } = useServerActionForm(
    action,
    {
      actionName: goal ? "updateGoalAction" : "createGoalAction",
      invalidateKeys: [["goals"], ["insights"]],
      store: "goals",
    },
  );
  useActionInvalidation(state, [["goals"], ["insights"]]);

  return (
    <GoalForm
      goal={goal}
      formRef={formRef}
      isPending={isPending}
      state={state}
      submitFormData={submitFormData}
    />
  );
}
