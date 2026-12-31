"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon } from "lucide-react";
import { useForm } from "react-hook-form";

import { ActionStatus } from "@/components/ui/action-status";
import { Button } from "@/components/ui/button";
import { FormDateInput } from "@/components/ui/form-date-input";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  budgetFormSchema,
  type BudgetFormValues,
} from "@/features/budgets/domain/budget.schema";
import {
  BUDGET_PERIOD_LABELS,
  BUDGET_PERIODS,
  SAME_BUDGET_MESSAGE,
} from "@/features/budgets/domain/constants";
import {
  createBudgetAction,
  updateBudgetAction,
} from "@/features/budgets/server/actions";
import { useServerActionForm } from "@/lib/actions/use-server-action-form";
import { useActionInvalidation } from "@/lib/actions/use-action-invalidation";

import { todayInputValue } from "@/features/transactions/domain/format";
import type { Budget } from "@/features/budgets/domain/types";
import type { Category } from "@/features/categories/domain/types";

import type { RefObject } from "react";
import type { ActionState } from "@/lib/actions/state";

type BudgetFormProps = {
  budget?: Budget;
  categories: Category[];
  others?: Budget[];
  formRef: RefObject<HTMLFormElement | null>;
  isPending: boolean;
  state: ActionState;
  submitFormData: () => void;
};

export function BudgetForm({
  budget,
  categories,
  others = [],
  formRef,
  isPending,
  state,
  submitFormData,
}: BudgetFormProps) {
  const {
    control,
    formState: { errors },
    handleSubmit,
    register,
    setError,
  } = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetFormSchema, undefined, { raw: true }),
    defaultValues: {
      amount: budget ? String(budget.amount) : "",
      category_id: budget?.category_id ?? "",
      end_date: budget?.end_date ?? "",
      is_active: budget?.is_active ?? true,
      period: budget?.period ?? "monthly",
      // A month's limit counts from the 1st, not from the day it was typed in.
      start_date: budget?.start_date ?? `${todayInputValue().slice(0, 8)}01`,
    },
  });
  const expenseCategories = categories.filter(
    (category) => category.type === "expense" || category.type === "both",
  );

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit((values) => {
        // Said here as well, so it is heard before anything is queued offline.
        const same = others.some(
          (other) =>
            other.id !== budget?.id &&
            (other.category_id ?? "") === (values.category_id ?? "") &&
            other.period === values.period,
        );
        if (same) {
          setError("category_id", { message: SAME_BUDGET_MESSAGE });
          return;
        }
        submitFormData();
      })}
      ref={formRef}
    >
      {budget ? <input name="id" type="hidden" value={budget.id} /> : null}
      <FormField
        error={errors.amount?.message ?? state.fieldErrors?.amount}
        htmlFor="amount"
        label="Limit"
      >
        <Input
          id="amount"
          inputMode="decimal"
          placeholder="10000"
          aria-invalid={!!(errors.amount ?? state.fieldErrors?.amount)}
          {...register("amount")}
        />
      </FormField>
      <FormField
        error={errors.category_id?.message ?? state.fieldErrors?.category_id}
        htmlFor="category_id"
        label="Category"
      >
        <Select
          id="category_id"
          aria-invalid={
            !!(errors.category_id ?? state.fieldErrors?.category_id)
          }
          {...register("category_id")}
        >
          <option value="">Overall spending</option>
          {expenseCategories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          error={errors.period?.message ?? state.fieldErrors?.period}
          htmlFor="period"
          label="Period"
        >
          <Select
            id="period"
            aria-invalid={!!(errors.period ?? state.fieldErrors?.period)}
            {...register("period")}
          >
            {BUDGET_PERIODS.map((period) => (
              <option key={period} value={period}>
                {BUDGET_PERIOD_LABELS[period]}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          error={errors.start_date?.message ?? state.fieldErrors?.start_date}
          htmlFor="start_date"
          label="Starts"
        >
          <FormDateInput
            control={control}
            name="start_date"
            id="start_date"
            aria-invalid={
              !!(errors.start_date ?? state.fieldErrors?.start_date)
            }
          />
        </FormField>
      </div>
      <FormField
        error={errors.end_date?.message ?? state.fieldErrors?.end_date}
        htmlFor="end_date"
        label="Ends"
      >
        <FormDateInput
          control={control}
          name="end_date"
          id="end_date"
          aria-invalid={!!(errors.end_date ?? state.fieldErrors?.end_date)}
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
        {isPending ? "Saving..." : budget ? "Update budget" : "Save budget"}
      </Button>
    </form>
  );
}

export function BudgetFormContainer({
  budget,
  categories,
  others,
}: {
  budget?: Budget;
  categories: Category[];
  others?: Budget[];
}) {
  const action = budget ? updateBudgetAction : createBudgetAction;
  const { formRef, isPending, state, submitFormData } = useServerActionForm(
    action,
    {
      actionName: budget ? "updateBudgetAction" : "createBudgetAction",
      invalidateKeys: [["budgets"], ["dashboard"], ["insights"]],
      store: "budgets",
    },
  );
  useActionInvalidation(state, [["budgets"], ["dashboard"], ["insights"]]);

  return (
    <BudgetForm
      budget={budget}
      categories={categories}
      others={others}
      formRef={formRef}
      isPending={isPending}
      state={state}
      submitFormData={submitFormData}
    />
  );
}
