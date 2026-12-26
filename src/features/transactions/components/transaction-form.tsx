"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import * as React from "react";
import { useForm, useWatch } from "react-hook-form";

import { queueTransactionSave } from "@/features/transactions/hooks/queue-transaction-change";
import { todayInputValue } from "@/features/transactions/domain/format";
import {
  transactionFormSchema,
  type TransactionFormValues,
} from "@/features/transactions/domain/transaction.schema";
import {
  emptyActionState,
  OFFLINE_ACTION_QUEUED_MESSAGE,
} from "@/lib/actions/state";
import { triggerHaptic } from "@/lib/haptics";
import { evaluateExpression } from "@/components/ui/keypad";

import type {
  Transaction,
  TransactionType,
} from "@/features/transactions/domain/types";
import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";
import type { Goal } from "@/features/goals/domain/types";
import type { Project } from "@/features/projects/domain/types";
import { DEFAULT_EXPENSE_CATEGORY_NAME } from "@/features/categories/domain/constants";
import type { RefObject } from "react";
import type { ActionState } from "@/lib/actions/state";

import { TransactionFormFields } from "./transaction-form-fields";

type TransactionFormProps = {
  accounts: Account[];
  categories: Category[];
  goals: Goal[];
  projects: Project[];
  transaction?: Transaction;
  compact?: boolean;
  formRef: RefObject<HTMLFormElement | null>;
  isPending: boolean;
  state: ActionState;
  submitFormData: (amount: string) => void;
};

const yesterdayInputValue = (): string => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split("T")[0];
};

export function TransactionForm({
  accounts,
  categories,
  goals,
  projects,
  transaction,
  formRef,
  isPending,
  state,
  submitFormData,
}: TransactionFormProps) {
  const defaultAccount =
    transaction?.account_id ??
    accounts.find((a) => a.is_default)?.id ??
    accounts[0]?.id ??
    "";

  const {
    formState: { errors },
    control,
    getValues,
    handleSubmit,
    register,
    reset,
    setValue,
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionFormSchema, undefined, { raw: true }),
    defaultValues: {
      type: transaction?.type ?? "expense",
      amount: transaction ? String(transaction.amount) : "",
      account_id: defaultAccount,
      category_id: transaction?.category_id ?? "",
      date: transaction?.date ?? todayInputValue(),
      merchant_name: transaction?.merchant_name ?? "",
      note: transaction?.note ?? "",
      project_id: transaction?.project_id ?? "",
      savings_goal_id: transaction?.savings_goal_id ?? "",
    },
  });

  const [showKeypad, setShowKeypad] = React.useState(true);

  const type = useWatch({ control, name: "type" }) as TransactionType;
  const amount = useWatch({ control, name: "amount" }) || "";
  const accountId = useWatch({ control, name: "account_id" }) || "";
  const categoryId = useWatch({ control, name: "category_id" }) || "";
  const dateVal = useWatch({ control, name: "date" });
  const projectId = (useWatch({ control, name: "project_id" }) as string) || "";
  const savingsGoalId =
    (useWatch({ control, name: "savings_goal_id" }) as string) || "";

  const visibleCategories = React.useMemo(
    () => categories.filter((c) => c.type === type || c.type === "both"),
    [categories, type],
  );

  const defaultCategory = React.useMemo(
    () =>
      transaction?.category_id ??
      visibleCategories.find((c) => c.name === DEFAULT_EXPENSE_CATEGORY_NAME)
        ?.id ??
      visibleCategories[0]?.id ??
      "",
    [visibleCategories, transaction],
  );

  const handledState = React.useRef<ActionState | null>(null);

  React.useEffect(() => {
    // Once per save: later data refreshes must not clear what is being typed.
    if (state.ok && handledState.current !== state) {
      handledState.current = state;
      triggerHaptic(20);
      if (!transaction) {
        reset({
          type: "expense",
          amount: "",
          account_id:
            accounts.find((a) => a.is_default)?.id ?? accounts[0]?.id ?? "",
          category_id:
            categories.find((c) => c.name === DEFAULT_EXPENSE_CATEGORY_NAME)
              ?.id ??
            categories.find((c) => c.type === "expense" || c.type === "both")
              ?.id ??
            "",
          date: todayInputValue(),
          merchant_name: "",
          note: "",
          project_id: "",
          savings_goal_id: "",
        });
      }
    }
  }, [accounts, categories, reset, state, transaction]);

  React.useEffect(() => {
    const current = getValues("category_id");
    const visible = visibleCategories.some((c) => c.id === current);
    if (type === "income") {
      if (current && !visible)
        setValue("category_id", "", { shouldValidate: true });
      return;
    }
    if (!visible)
      setValue("category_id", defaultCategory, { shouldValidate: true });
  }, [defaultCategory, getValues, setValue, type, visibleCategories]);

  React.useEffect(() => {
    if (type === "income") {
      setValue("project_id", "", { shouldValidate: true });
    } else {
      setValue("savings_goal_id", "", { shouldValidate: true });
    }
  }, [setValue, type]);

  const handleFormSubmit = (data: TransactionFormValues) => {
    data.amount = evaluateExpression(String(data.amount));
    submitFormData(String(data.amount));
  };

  const mobileSavingsGoals = React.useMemo(
    () => [
      { id: "", name: "No linked goal" },
      ...goals.map((g) => ({ id: g.id, name: g.name })),
    ],
    [goals],
  );
  const mobileProjects = React.useMemo(
    () => [
      { id: "", name: "No project" },
      ...projects.map((p) => ({ id: p.id, name: p.name })),
    ],
    [projects],
  );
  const visibleState =
    transaction?.syncPending && !state.message
      ? {
          fieldErrors: {},
          message: OFFLINE_ACTION_QUEUED_MESSAGE,
          ok: true,
        }
      : state;

  return (
    <TransactionFormFields
      register={register}
      setValue={setValue}
      errors={errors}
      control={control}
      accounts={accounts}
      categories={categories}
      goals={goals}
      projects={projects}
      transaction={transaction}
      isPending={isPending}
      state={visibleState}
      showKeypad={showKeypad}
      setShowKeypad={setShowKeypad}
      type={type}
      amount={String(amount)}
      accountId={String(accountId)}
      categoryId={String(categoryId)}
      dateVal={String(dateVal)}
      projectId={projectId}
      savingsGoalId={savingsGoalId}
      visibleCategories={visibleCategories}
      yesterdayInputValue={yesterdayInputValue}
      mobileSavingsGoals={mobileSavingsGoals}
      mobileProjects={mobileProjects}
      handleSubmit={handleSubmit}
      handleFormSubmit={handleFormSubmit}
      formRef={formRef}
    />
  );
}

export function TransactionFormContainer({
  accounts,
  categories,
  goals = [],
  projects = [],
  transaction,
  onSaved,
}: {
  accounts: Account[];
  categories: Category[];
  goals?: Goal[];
  projects?: Project[];
  transaction?: Transaction;
  onSaved?: () => void;
}) {
  const formRef = React.useRef<HTMLFormElement>(null);
  const lastSubmitAt = React.useRef(0);
  const [state, formAction, isPending] = React.useActionState(
    async (_previous: ActionState, formData: FormData) => {
      const result = await queueTransactionSave(formData, transaction);
      if (result.ok) onSaved?.();

      return result;
    },
    emptyActionState,
  );

  const submitFormData = (amount: string) => {
    // A double or triple tap on Save must add only one entry.
    if (!formRef.current || Date.now() - lastSubmitAt.current < 800) return;
    lastSubmitAt.current = Date.now();

    const formData = new FormData(formRef.current);
    formData.set("amount", amount);
    React.startTransition(() => formAction(formData));
  };

  return (
    <TransactionForm
      accounts={accounts}
      categories={categories}
      goals={goals}
      projects={projects}
      transaction={transaction}
      formRef={formRef}
      isPending={isPending}
      state={state}
      submitFormData={submitFormData}
    />
  );
}
