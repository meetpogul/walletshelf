"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import * as React from "react";
import { useForm, useWatch } from "react-hook-form";

import { DEFAULT_EXPENSE_CATEGORY_NAME } from "@/features/categories/domain/constants";
import { todayInputValue } from "@/features/transactions/domain/format";
import {
  transactionFormSchema,
  type TransactionFormValues,
} from "@/features/transactions/domain/transaction.schema";

import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";
import type {
  Transaction,
  TransactionType,
} from "@/features/transactions/domain/types";

// The name of the category preselected for money coming in.
const DEFAULT_INCOME_CATEGORY_NAME = "Salary";

type Options = {
  accounts: Account[];
  categories: Category[];
  transaction?: Transaction;
  initialType?: TransactionType;
  initialAccountId?: string;
  // Leave the category for the person to choose instead of guessing one.
  askCategory?: boolean;
};

// Form state for adding or editing an entry, with sensible preselections so the
// usual case needs only an amount and Save.
export function useTransactionForm({
  accounts,
  categories,
  transaction,
  initialType = "expense",
  initialAccountId,
  askCategory = false,
}: Options) {
  const defaultAccountId =
    accounts.find((a) => a.id === initialAccountId)?.id ??
    accounts.find((a) => a.is_default)?.id ??
    accounts[0]?.id ??
    "";

  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionFormSchema, undefined, { raw: true }),
    defaultValues: {
      type: transaction?.type ?? initialType,
      amount: transaction ? String(transaction.amount) : "",
      account_id: transaction?.account_id ?? defaultAccountId,
      to_account_id: transaction?.to_account_id ?? "",
      category_id: transaction?.category_id ?? "",
      date: transaction?.date ?? todayInputValue(),
      merchant_name: transaction?.merchant_name ?? "",
      note: transaction?.note ?? "",
      project_id: transaction?.project_id ?? "",
      savings_goal_id: transaction?.savings_goal_id ?? "",
    },
  });
  const { control, getValues, setValue } = form;

  const type = useWatch({ control, name: "type" }) as TransactionType;
  const values = {
    type,
    amount: String(useWatch({ control, name: "amount" }) || ""),
    accountId: String(useWatch({ control, name: "account_id" }) || ""),
    toAccountId: String(useWatch({ control, name: "to_account_id" }) || ""),
    categoryId: String(useWatch({ control, name: "category_id" }) || ""),
    date: String(useWatch({ control, name: "date" })),
  };

  const visibleCategories = React.useMemo(
    () => categories.filter((c) => c.type === type || c.type === "both"),
    [categories, type],
  );

  // A choice that does not fit the chosen type is replaced by the usual one.
  React.useEffect(() => {
    if (type === "transfer") return;

    const current = getValues("category_id");
    if (visibleCategories.some((c) => c.id === current)) return;
    // An entry saved without a category keeps none until one is picked.
    if (transaction && !transaction.category_id && transaction.type === type) {
      if (current) setValue("category_id", "");
      return;
    }
    if (askCategory) {
      if (current) setValue("category_id", "");
      return;
    }

    const usualName =
      type === "income"
        ? DEFAULT_INCOME_CATEGORY_NAME
        : DEFAULT_EXPENSE_CATEGORY_NAME;
    const usual = visibleCategories.find((c) => c.name === usualName);
    const fallback = type === "income" ? "" : visibleCategories[0]?.id;
    setValue("category_id", usual?.id ?? fallback ?? "");
  }, [
    askCategory,
    getValues,
    setValue,
    transaction,
    type,
    values.categoryId,
    visibleCategories,
  ]);

  React.useEffect(() => {
    if (type !== "transfer") return;

    const to = getValues("to_account_id");
    if (!to || to === values.accountId) {
      setValue(
        "to_account_id",
        accounts.find((a) => a.id !== values.accountId)?.id ?? "",
      );
    }
  }, [accounts, getValues, setValue, type, values.accountId]);

  // Opened to check a card: a transfer there pays the card, so it goes under To.
  // Must stay after the effect above, which would otherwise choose To again.
  const cardId = accounts.find(
    (a) => a.id === initialAccountId && a.type === "credit_card",
  )?.id;
  const banks = accounts.filter((a) => a.type !== "credit_card");
  const payerId =
    (banks.find((a) => a.is_default) ?? banks[0])?.id ??
    accounts.find((a) => a.id !== cardId)?.id;
  const movedCard = React.useRef(false);
  // Once per switch to Transfer: what is chosen afterwards is left alone.
  const filledTo = React.useRef(false);
  React.useEffect(() => {
    if (!cardId || !payerId) return;

    if (type !== "transfer") {
      filledTo.current = false;
      if (movedCard.current) setValue("account_id", cardId);
      movedCard.current = false;
    } else if (!filledTo.current) {
      // To does not list the From account, so the card has to leave From first.
      if (values.accountId === cardId) {
        movedCard.current = true;
        setValue("account_id", payerId);
      } else {
        filledTo.current = true;
        setValue("to_account_id", cardId);
      }
    }
  }, [cardId, payerId, setValue, type, values.accountId]);

  React.useEffect(() => {
    if (type !== "expense") setValue("project_id", "");
    if (type !== "income") setValue("savings_goal_id", "");
  }, [setValue, type]);

  // The next entry starts from the same defaults, keeping the chosen type.
  const resetForNextEntry = React.useCallback(() => {
    form.reset({
      type: getValues("type"),
      amount: "",
      account_id: defaultAccountId,
      to_account_id: "",
      category_id: "",
      date: todayInputValue(),
      merchant_name: "",
      note: "",
      project_id: "",
      savings_goal_id: "",
    });
  }, [defaultAccountId, form, getValues]);

  return { form, values, visibleCategories, resetForNextEntry };
}
