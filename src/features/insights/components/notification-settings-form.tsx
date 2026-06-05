"use client";

import { SaveIcon } from "lucide-react";

import { ActionStatus } from "@/components/ui/action-status";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  NOTIFICATION_THRESHOLD_LIMITS,
} from "@/features/insights/domain/constants";
import { updateNotificationSettingsAction } from "@/features/insights/server/actions";
import { useServerActionForm } from "@/lib/actions/use-server-action-form";
import { useActionInvalidation } from "@/lib/actions/use-action-invalidation";

import type { NotificationSettings } from "../domain/types";
import type { ActionState } from "@/lib/actions/state";
import type { RefObject } from "react";

type NotificationSettingsFormProps = {
  formRef: RefObject<HTMLFormElement | null>;
  isPending: boolean;
  settings: NotificationSettings | null;
  state: ActionState;
  submitFormData: () => void;
};

export function NotificationSettingsForm({
  formRef,
  isPending,
  settings,
  state,
  submitFormData,
}: NotificationSettingsFormProps) {
  if (!settings) {
    return (
      <Empty
        description="A settings row is created when your profile is ready."
        title="Notification settings unavailable"
      />
    );
  }

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        submitFormData();
      }}
      ref={formRef}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Toggle
          name="budget_alert"
          defaultChecked={settings.budget_alert}
          label="Budget alerts"
        />
        <Toggle
          name="large_transaction_alert"
          defaultChecked={settings.large_transaction_alert}
          label="Large transactions"
        />
        <Toggle
          name="emi_reminder"
          defaultChecked={settings.emi_reminder}
          label="EMI reminders"
        />
        <Toggle
          name="recurring_reminder"
          defaultChecked={settings.recurring_reminder}
          label="Recurring reminders"
        />
        <Toggle
          name="daily_limit_alert"
          defaultChecked={settings.daily_limit_alert}
          label="Daily limit"
        />
        <Toggle
          name="monthly_report"
          defaultChecked={settings.monthly_report}
          label="Monthly report"
        />
        <Toggle
          name="weekly_digest"
          defaultChecked={settings.weekly_digest}
          label="Weekly digest"
        />
        <Toggle
          name="low_balance_alert"
          defaultChecked={settings.low_balance_alert}
          label="Low balance"
        />
        <Toggle
          name="debt_reminder"
          defaultChecked={settings.debt_reminder}
          label="Debt reminders"
        />
        <Toggle
          name="savings_milestone_alert"
          defaultChecked={settings.savings_milestone_alert}
          label="Savings milestones"
        />
        <Toggle
          name="loan_milestone_alert"
          defaultChecked={settings.loan_milestone_alert}
          label="Loan milestones"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField
          defaultValue={settings.budget_alert_threshold}
          error={state.fieldErrors?.budget_alert_threshold}
          label="Budget threshold"
          max={NOTIFICATION_THRESHOLD_LIMITS.budget_alert_threshold.max}
          min={NOTIFICATION_THRESHOLD_LIMITS.budget_alert_threshold.min}
          name="budget_alert_threshold"
        />
        <NumberField
          defaultValue={
            settings.large_transaction_amount ??
            DEFAULT_NOTIFICATION_SETTINGS.large_transaction_amount
          }
          error={state.fieldErrors?.large_transaction_amount}
          label="Large transaction"
          min={NOTIFICATION_THRESHOLD_LIMITS.large_transaction_amount.min}
          name="large_transaction_amount"
        />
        <NumberField
          defaultValue={settings.emi_reminder_days}
          error={state.fieldErrors?.emi_reminder_days}
          label="EMI reminder days"
          max={NOTIFICATION_THRESHOLD_LIMITS.emi_reminder_days.max}
          min={NOTIFICATION_THRESHOLD_LIMITS.emi_reminder_days.min}
          name="emi_reminder_days"
        />
        <NumberField
          defaultValue={settings.recurring_reminder_days}
          error={state.fieldErrors?.recurring_reminder_days}
          label="Recurring reminder days"
          max={NOTIFICATION_THRESHOLD_LIMITS.recurring_reminder_days.max}
          min={NOTIFICATION_THRESHOLD_LIMITS.recurring_reminder_days.min}
          name="recurring_reminder_days"
        />
        <NumberField
          defaultValue={settings.debt_reminder_days}
          error={state.fieldErrors?.debt_reminder_days}
          label="Debt reminder days"
          max={NOTIFICATION_THRESHOLD_LIMITS.debt_reminder_days.max}
          min={NOTIFICATION_THRESHOLD_LIMITS.debt_reminder_days.min}
          name="debt_reminder_days"
        />
      </div>
      <ActionStatus state={state} />
      <Button className="h-11 w-full" disabled={isPending}>
        <SaveIcon data-icon="inline-start" />
        {isPending ? "Saving..." : "Save settings"}
      </Button>
    </form>
  );
}

export function NotificationSettingsFormContainer({
  settings,
}: {
  settings: NotificationSettings | null;
}) {
  const { formRef, isPending, state, submitFormData } = useServerActionForm(
    updateNotificationSettingsAction,
    {
      actionName: "updateNotificationSettingsAction",
      invalidateKeys: [["insights"], ["insights", "settings"]],
      store: "notification_settings",
    },
  );
  useActionInvalidation(state, [["insights"], ["insights", "settings"]]);

  return (
    <NotificationSettingsForm
      formRef={formRef}
      isPending={isPending}
      settings={settings}
      state={state}
      submitFormData={submitFormData}
    />
  );
}

function Toggle({
  defaultChecked,
  label,
  name,
}: {
  defaultChecked: boolean;
  label: string;
  name: string;
}) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm font-medium">
      <span>{label}</span>
      <input
        className="size-4 accent-current"
        defaultChecked={defaultChecked}
        name={name}
        type="checkbox"
      />
    </label>
  );
}

function NumberField({
  defaultValue,
  error,
  label,
  max,
  min,
  name,
}: {
  defaultValue: number;
  error?: string;
  label: string;
  max?: number;
  min: number;
  name: string;
}) {
  return (
    <FormField error={error} htmlFor={name} label={label}>
      <Input
        aria-invalid={!!error}
        defaultValue={defaultValue}
        id={name}
        inputMode="decimal"
        max={max}
        min={min}
        name={name}
        type="number"
      />
    </FormField>
  );
}
