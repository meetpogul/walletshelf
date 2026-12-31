import { indiaDateKey } from "@/shared/domain/india-date";
import "server-only";

import { getBudgets } from "@/features/budgets/server/queries";
import { getDebts } from "@/features/debts/server/queries";
import { getGoals } from "@/features/goals/server/queries";
import { getLoans } from "@/features/loans/server/queries";
import { getRecurringRules } from "@/features/recurring/server/queries";
import { getTransactions } from "@/features/transactions/server/queries";
import { createClient } from "@/platform/supabase/server";

import { generateAlerts } from "../domain/alerts";
import { isLending } from "@/features/transactions/domain/lending";
import {
  buildMonthlyReport,
  buildTrendInsights,
  buildTrendPoints,
} from "../domain/metrics";
import { mapEmiReminderRow } from "../infrastructure/alert-row.mapper";
import { mapFinancialHealthRow } from "../infrastructure/financial-health-row.mapper";
import { mapNotificationSettingsRow } from "../infrastructure/notification-settings-row.mapper";

import type {
  HealthScoreRow,
  InsightsOverview,
  NotificationSettings,
} from "../domain/types";
import type { RecurringRule } from "@/features/recurring/domain/types";
import type { Transaction } from "@/features/transactions/domain/types";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

export async function getInsightsOverview(
  supabase: SupabaseClient,
): Promise<InsightsOverview> {
  const now = new Date();
  const settings = await getNotificationSettings(supabase);
  const [
    health,
    entries,
    budgets,
    recurringRules,
    dailyLimit,
    emiReminders,
    debts,
    goals,
    loans,
  ] = await Promise.all([
    getFinancialHealth(supabase),
    getTransactions(supabase, { from: getMonthsAgoDate(now, 5) }),
    getBudgets(supabase),
    getRecurringRules(supabase),
    getDailyLimit(supabase),
    getEmiReminders(supabase),
    getDebts(supabase),
    getGoals(supabase),
    getLoans(supabase),
  ]);
  const transactions = (entries as Transaction[]).filter(
    (entry) => !isLending(entry),
  );
  const report = buildMonthlyReport(transactions, now);
  const trendPoints = buildTrendPoints(transactions, now);
  const dueRecurringRules = getDueRecurringRules(
    recurringRules,
    settings?.recurring_reminder_days ?? 0,
    now,
  );
  const alerts = generateAlerts({
    budgets,
    dailyExpense: getDailyExpense(transactions, now),
    dailyLimit,
    debts,
    emiReminders,
    goals,
    loans,
    now,
    recurringRules: dueRecurringRules,
    settings,
    transactions: getCurrentMonthTransactions(transactions, now),
  });

  return {
    alerts,
    health,
    report,
    settings,
    trendInsights: buildTrendInsights(trendPoints),
    trendPoints,
  };
}

export async function getNotificationSettings(
  supabase: SupabaseClient,
): Promise<NotificationSettings | null> {
  const { data, error } = await supabase
    .from("notification_settings")
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return mapNotificationSettingsRow(data);
}

async function getFinancialHealth(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("financial_health")
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return mapFinancialHealthRow(data as HealthScoreRow | null);
}

export async function getDailyLimit(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("profiles")
    .select("daily_limit")
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  const value = data?.daily_limit;

  return value === null || value === undefined ? null : Number(value);
}

async function getEmiReminders(supabase: SupabaseClient) {
  const { data, error } = await supabase.from("emi_reminders").select("*");

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map(mapEmiReminderRow);
}

function getCurrentMonthTransactions(
  transactions: Awaited<ReturnType<typeof getTransactions>>,
  now: Date,
) {
  const monthKey = monthKeyFromDate(now);

  return transactions.filter((transaction: { date: string }) =>
    transaction.date.startsWith(monthKey),
  );
}

function getDailyExpense(
  transactions: Awaited<ReturnType<typeof getTransactions>>,
  now: Date,
) {
  const dayKey = indiaDateKey(now);

  return transactions
    .filter(
      (transaction: { type: string; date: string }) =>
        transaction.type === "expense" && transaction.date === dayKey,
    )
    .reduce(
      (sum: number, transaction: { amount: number }) =>
        sum + transaction.amount,
      0,
    );
}

function getDueRecurringRules(
  rules: RecurringRule[],
  reminderDays: number,
  now: Date,
) {
  const maxDate = new Date(now);
  maxDate.setDate(maxDate.getDate() + reminderDays);
  const maxKey = indiaDateKey(maxDate);

  return rules.filter((rule) => rule.is_active && rule.next_due_date <= maxKey);
}

function getMonthsAgoDate(now: Date, monthsAgo: number) {
  return new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1)
    .toISOString()
    .slice(0, 10);
}

function monthKeyFromDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}
