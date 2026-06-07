"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon } from "lucide-react";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { ActionStatus } from "@/components/ui/action-status";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  RECURRING_FREQUENCIES,
  RECURRING_FREQUENCY_LABELS,
} from "@/features/recurring/domain/constants";
import {
  recurringRuleFormSchema,
  type RecurringRuleFormValues,
} from "@/features/recurring/domain/recurring.schema";
import {
  createRecurringRuleAction,
  updateRecurringRuleAction,
} from "@/features/recurring/server/actions";
import { todayInputValue } from "@/features/transactions/domain/format";
import { useActionInvalidation } from "@/lib/actions/use-action-invalidation";
import { useServerActionForm } from "@/lib/actions/use-server-action-form";
import { cn } from "@/lib/utils";
import { ScheduleAdvancedOptions } from "./schedule-advanced-options";

import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";
import type { RecurringRule } from "@/features/recurring/domain/types";
import type { ActionState } from "@/lib/actions/state";
import type { RefObject } from "react";

type RecurringRuleFormProps = {
  accounts: Account[];
  categories: Category[];
  rule?: RecurringRule;
  formRef: RefObject<HTMLFormElement | null>;
  isPending: boolean;
  state: ActionState;
  submitFormData: () => void;
};

export function RecurringRuleForm({
  accounts,
  categories,
  rule,
  formRef,
  isPending,
  state,
  submitFormData,
}: RecurringRuleFormProps) {
  const [advancedOpen, setAdvancedOpen] = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      window.sessionStorage.getItem("finance-schedule-advanced") === "open"
    );
  });
  const defaultAccount =
    rule?.account_id ??
    accounts.find((account) => account.is_default)?.id ??
    accounts[0]?.id ??
    "";
  const {
    control,
    formState: { errors },
    handleSubmit,
    register,
    setValue,
  } = useForm<RecurringRuleFormValues>({
    resolver: zodResolver(recurringRuleFormSchema, undefined, { raw: true }),
    defaultValues: {
      account_id: defaultAccount,
      amount: rule?.amount ? String(rule.amount) : "",
      amount_type: rule?.amount_type ?? "fixed",
      category_id: rule?.category_id ?? "",
      custom_interval_days: rule?.custom_interval_days
        ? String(rule.custom_interval_days)
        : "",
      end_date: rule?.end_date ?? "",
      frequency: rule?.frequency ?? "monthly",
      is_active: rule?.is_active ?? true,
      ledger_action:
        rule?.ledger_action === "auto_post" ? "auto_post" : "manual_approval",
      name: rule?.name ?? "",
      next_due_date: rule?.next_due_date ?? todayInputValue(),
      note: rule?.note ?? "",
      notification_message: rule?.notification_message ?? "",
      schedule_kind:
        rule?.schedule_kind === "notification_only"
          ? "notification_only"
          : "standard",
      start_date: rule?.start_date ?? todayInputValue(),
      type: rule?.type ?? "expense",
    },
  });
  const scheduleKind = useWatch({ control, name: "schedule_kind" });
  const transactionType = useWatch({ control, name: "type" });
  const amountType = useWatch({ control, name: "amount_type" });
  const frequency = useWatch({ control, name: "frequency" });
  const visibleCategories = useMemo(
    () =>
      categories.filter(
        (category) =>
          category.type === transactionType || category.type === "both",
      ),
    [categories, transactionType],
  );
  const standard = scheduleKind === "standard";

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={handleSubmit(submitFormData)}
      ref={formRef}
    >
      {rule ? <input name="id" type="hidden" value={rule.id} /> : null}
      <input type="hidden" {...register("start_date")} />
      <input type="hidden" {...register("schedule_kind")} />
      <div className="bg-muted grid grid-cols-2 rounded-lg border p-1">
        {[
          { id: "standard" as const, label: "Money" },
          { id: "notification_only" as const, label: "Reminder only" },
        ].map((item) => (
          <button
            className={cn(
              "h-9 rounded-md text-sm font-medium transition-colors",
              scheduleKind === item.id
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
            key={item.id}
            onClick={() =>
              setValue("schedule_kind", item.id, {
                shouldDirty: true,
                shouldValidate: true,
              })
            }
            type="button"
          >
            {item.label}
          </button>
        ))}
      </div>
      <FormField
        error={errors.name?.message ?? state.fieldErrors?.name}
        htmlFor="schedule_name"
        label="Name"
      >
        <Input
          id="schedule_name"
          placeholder={standard ? "Electricity bill" : "Renew insurance"}
          {...register("name")}
        />
      </FormField>
      {standard ? (
        <>
          <input type="hidden" {...register("type")} />
          <div className="bg-muted grid grid-cols-2 rounded-lg border p-1">
            {(["expense", "income"] as const).map((item) => (
              <button
                className={cn(
                  "h-9 rounded-md text-sm font-medium capitalize transition-colors",
                  transactionType === item
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
                key={item}
                onClick={() =>
                  setValue("type", item, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                type="button"
              >
                {item}
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField htmlFor="amount_type" label="Amount">
              <Select id="amount_type" {...register("amount_type")}>
                <option value="fixed">Fixed</option>
                <option value="variable">Variable each cycle</option>
              </Select>
            </FormField>
            {amountType === "fixed" ? (
              <FormField
                error={errors.amount?.message ?? state.fieldErrors?.amount}
                htmlFor="schedule_amount"
                label="Amount (INR)"
              >
                <Input
                  id="schedule_amount"
                  inputMode="decimal"
                  placeholder="2,500"
                  {...register("amount")}
                />
              </FormField>
            ) : null}
          </div>
        </>
      ) : (
        <>
          <input type="hidden" {...register("type")} />
          <input type="hidden" {...register("amount_type")} />
          <input type="hidden" {...register("ledger_action")} />
          <FormField
            htmlFor="notification_message"
            label="Notification message"
          >
            <Textarea
              id="notification_message"
              placeholder="What should the reminder say?"
              {...register("notification_message")}
            />
          </FormField>
        </>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          error={errors.frequency?.message ?? state.fieldErrors?.frequency}
          htmlFor="schedule_frequency"
          label="Frequency"
        >
          <Select id="schedule_frequency" {...register("frequency")}>
            {RECURRING_FREQUENCIES.map((item) => (
              <option key={item} value={item}>
                {RECURRING_FREQUENCY_LABELS[item]}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField
          error={
            errors.next_due_date?.message ?? state.fieldErrors?.next_due_date
          }
          htmlFor="schedule_next_due_date"
          label="First due date"
        >
          <Input
            id="schedule_next_due_date"
            type="date"
            {...register("next_due_date")}
          />
        </FormField>
      </div>
      {frequency === "custom" ? (
        <FormField
          error={
            errors.custom_interval_days?.message ??
            state.fieldErrors?.custom_interval_days
          }
          htmlFor="custom_interval_days"
          label="Repeat every (days)"
        >
          <Input
            id="custom_interval_days"
            inputMode="numeric"
            min={1}
            {...register("custom_interval_days")}
          />
        </FormField>
      ) : null}
      {standard ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            error={errors.account_id?.message ?? state.fieldErrors?.account_id}
            htmlFor="schedule_account_id"
            label="Account"
          >
            <Select id="schedule_account_id" {...register("account_id")}>
              <option value="">Choose account</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField
            error={
              errors.ledger_action?.message ?? state.fieldErrors?.ledger_action
            }
            htmlFor="schedule_ledger_action"
            label="When due"
          >
            <Select id="schedule_ledger_action" {...register("ledger_action")}>
              <option value="manual_approval">Ask before posting</option>
              {amountType === "fixed" ? (
                <option value="auto_post">Post automatically</option>
              ) : null}
            </Select>
          </FormField>
        </div>
      ) : null}
      <ScheduleAdvancedOptions
        categories={visibleCategories}
        errors={errors}
        onOpenChange={(open) => {
          setAdvancedOpen(open);
          window.sessionStorage.setItem(
            "finance-schedule-advanced",
            open ? "open" : "closed",
          );
        }}
        open={advancedOpen}
        register={register}
        standard={standard}
        state={state}
      />
      <label className="flex items-center gap-2 text-sm">
        <input
          className="border-input size-4 rounded"
          type="checkbox"
          {...register("is_active")}
        />
        Active
      </label>
      <ActionStatus state={state} />
      <Button disabled={isPending || (standard && accounts.length === 0)}>
        <CheckIcon data-icon="inline-start" />
        {isPending ? "Saving..." : rule ? "Update schedule" : "Save schedule"}
      </Button>
    </form>
  );
}

export function RecurringRuleFormContainer({
  accounts,
  categories,
  rule,
}: {
  accounts: Account[];
  categories: Category[];
  rule?: RecurringRule;
}) {
  const action = rule ? updateRecurringRuleAction : createRecurringRuleAction;
  const { formRef, isPending, state, submitFormData } = useServerActionForm(
    action,
    {
      actionName: rule
        ? "updateRecurringRuleAction"
        : "createRecurringRuleAction",
      invalidateKeys: [["schedules"], ["scheduled-events"], ["insights"]],
      store: "recurring_rules",
    },
  );
  useActionInvalidation(state, [
    ["schedules"],
    ["scheduled-events"],
    ["insights"],
  ]);

  return (
    <RecurringRuleForm
      accounts={accounts}
      categories={categories}
      rule={rule}
      formRef={formRef}
      isPending={isPending}
      state={state}
      submitFormData={submitFormData}
    />
  );
}
