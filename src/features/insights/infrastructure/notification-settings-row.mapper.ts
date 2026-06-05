import type { NotificationSettings } from "../domain/types";

export function mapNotificationSettingsRow(
  row: Record<string, unknown> | null,
): NotificationSettings | null {
  if (!row) {
    return null;
  }

  return {
    budget_alert: Boolean(row.budget_alert),
    budget_alert_threshold: Number(row.budget_alert_threshold ?? 80),
    created_at: String(row.created_at ?? ""),
    daily_limit_alert: Boolean(row.daily_limit_alert),
    debt_reminder: Boolean(row.debt_reminder),
    debt_reminder_days: Number(row.debt_reminder_days ?? 3),
    emi_reminder: Boolean(row.emi_reminder),
    emi_reminder_days: Number(row.emi_reminder_days ?? 2),
    id: String(row.id ?? ""),
    large_transaction_alert: Boolean(row.large_transaction_alert),
    large_transaction_amount: nullableNumber(row.large_transaction_amount),
    loan_milestone_alert: Boolean(row.loan_milestone_alert),
    low_balance_alert: Boolean(row.low_balance_alert),
    monthly_report: Boolean(row.monthly_report),
    recurring_reminder: Boolean(row.recurring_reminder),
    recurring_reminder_days: Number(row.recurring_reminder_days ?? 1),
    savings_milestone_alert: Boolean(row.savings_milestone_alert),
    updated_at: String(row.updated_at ?? ""),
    user_id: String(row.user_id ?? ""),
    weekly_digest: Boolean(row.weekly_digest),
  };
}

function nullableNumber(value: unknown) {
  if (value === undefined) {
    return null;
  }

  if (value === null) {
    return null;
  }

  return Number(value);
}
