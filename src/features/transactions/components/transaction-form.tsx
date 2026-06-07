"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import * as React from "react";
import { useForm, useWatch } from "react-hook-form";

import {
  createTransactionAction,
  updateTransactionAction,
} from "@/features/transactions/server/actions";
import { todayInputValue } from "@/features/transactions/domain/format";
import {
  transactionFormSchema,
  type TransactionFormValues,
} from "@/features/transactions/domain/transaction.schema";
import { useServerActionForm } from "@/lib/actions/use-server-action-form";
import { useActionInvalidation } from "@/lib/actions/use-action-invalidation";
import { OFFLINE_ACTION_QUEUED_MESSAGE } from "@/lib/actions/state";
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
  submitFormData: () => void;
};

const yesterdayInputValue = (): string => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split("T")[0];
};

const transactionInvalidateKeys = [
  ["accounts"],
  ["budgets"],
  ["dashboard"],
  ["goals"],
  ["insights"],
  ["projects"],
  ["transactions"],
];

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

  React.useEffect(() => {
    if (state.ok) {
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
  }, [accounts, categories, reset, state.ok, transaction]);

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
    submitFormData();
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
}: {
  accounts: Account[];
  categories: Category[];
  goals?: Goal[];
  projects?: Project[];
  transaction?: Transaction;
}) {
  const action = transaction
    ? updateTransactionAction
    : createTransactionAction;
  const { formRef, isPending, state, submitFormData } = useServerActionForm(
    action,
    {
      actionName: transaction
        ? "updateTransactionAction"
        : "createTransactionAction",
      invalidateKeys: transactionInvalidateKeys,
      store: "transactions",
    },
  );
  useActionInvalidation(state, transactionInvalidateKeys);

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
