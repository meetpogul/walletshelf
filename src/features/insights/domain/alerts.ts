import type {
  EmiReminderRow,
  GeneratedAlert,
  NotificationSettings,
} from "./types";
import type { BudgetWithUsage } from "@/features/budgets/domain/types";
import type { Debt } from "@/features/debts/domain/types";
import type { Goal } from "@/features/goals/domain/types";
import type {
  LoanAnalytics,
  LoanProgress,
} from "@/features/loans/domain/types";
import type { RecurringRule } from "@/features/recurring/domain/types";
import type { Transaction } from "@/features/transactions/domain/types";

type AlertInput = {
  budgets: BudgetWithUsage[];
  dailyExpense: number;
  dailyLimit: number | null;
  debts?: Debt[];
  emiReminders: EmiReminderRow[];
  goals?: Goal[];
  loans?: Array<LoanAnalytics & { progress?: LoanProgress }>;
  now?: Date;
  recurringRules: RecurringRule[];
  settings: NotificationSettings | null;
  transactions: Transaction[];
};

export function generateAlerts(input: AlertInput): GeneratedAlert[] {
  const settings = input.settings;

  if (!settings) {
    return [];
  }

  return [
    ...generateBudgetAlerts(input.budgets, settings),
    ...generateLargeTransactionAlerts(input.transactions, settings),
    ...generateDailyLimitAlert(input.dailyExpense, input.dailyLimit, settings),
    ...generateEmiAlerts(input.emiReminders, settings),
    ...generateRecurringAlerts(input.recurringRules, settings),
    ...generateDebtAlerts(input.debts ?? [], settings, input.now ?? new Date()),
    ...generateLowBalanceAlerts(input.loans ?? [], settings),
    ...generateSavingsMilestoneAlerts(input.goals ?? [], settings),
    ...generateLoanMilestoneAlerts(input.loans ?? [], settings),
  ].sort(
    (left, right) => severityRank(right.severity) - severityRank(left.severity),
  );
}

function generateBudgetAlerts(
  budgets: BudgetWithUsage[],
  settings: NotificationSettings,
) {
  if (!settings.budget_alert) {
    return [];
  }

  return budgets
    .filter(
      (budget) =>
        budget.is_active &&
        budget.usage.percentUsed >= settings.budget_alert_threshold,
    )
    .map<GeneratedAlert>((budget) => ({
      description: `${Math.round(budget.usage.percentUsed)}% used for ${
        budget.categories?.name ?? "overall spending"
      }.`,
      id: `budget-${budget.id}`,
      severity: budget.usage.percentUsed >= 100 ? "critical" : "warning",
      status: "active",
      title: "Budget needs attention",
      type: "budget",
    }));
}

function generateLargeTransactionAlerts(
  transactions: Transaction[],
  settings: NotificationSettings,
) {
  if (
    !settings.large_transaction_alert ||
    settings.large_transaction_amount === null
  ) {
    return [];
  }

  return transactions
    .filter(
      (transaction) => transaction.amount >= settings.large_transaction_amount!,
    )
    .slice(0, 5)
    .map<GeneratedAlert>((transaction) => ({
      description: `${transaction.merchant_name ?? transaction.note ?? "Transaction"} is above your large transaction threshold.`,
      id: `large-transaction-${transaction.id}`,
      severity: "info",
      status: "active",
      title: "Large transaction recorded",
      type: "large_transaction",
    }));
}

function generateDailyLimitAlert(
  dailyExpense: number,
  dailyLimit: number | null,
  settings: NotificationSettings,
) {
  if (!settings.daily_limit_alert || dailyLimit === null || dailyLimit <= 0) {
    return [];
  }

  if (dailyExpense < dailyLimit) {
    return [];
  }

  return [
    {
      description: `Today's spending has reached ${Math.round(
        (dailyExpense / dailyLimit) * 100,
      )}% of your daily limit.`,
      id: "daily-limit",
      severity: "warning",
      status: "active",
      title: "Daily limit reached",
      type: "daily_limit",
    } satisfies GeneratedAlert,
  ];
}

function generateEmiAlerts(
  reminders: EmiReminderRow[],
  settings: NotificationSettings,
) {
  if (!settings.emi_reminder) {
    return [];
  }

  return reminders.map<GeneratedAlert>((reminder) => ({
    description: `${reminder.loan_name ?? "Loan"} EMI is due in ${
      reminder.days_until_emi ?? 0
    } day${Number(reminder.days_until_emi ?? 0) === 1 ? "" : "s"}.`,
    id: `emi-${reminder.loan_id ?? reminder.loan_name ?? "loan"}`,
    severity:
      reminder.insufficient_balance || reminder.low_balance_warning
        ? "critical"
        : "info",
    status: "active",
    title: "Upcoming EMI",
    type: "emi",
  }));
}

function generateRecurringAlerts(
  rules: RecurringRule[],
  settings: NotificationSettings,
) {
  if (!settings.recurring_reminder) {
    return [];
  }

  return rules.slice(0, 5).map<GeneratedAlert>((rule) => ({
    description: `${rule.note ?? "Recurring transaction"} is due on ${rule.next_due_date}.`,
    id: `recurring-${rule.id}`,
    severity: "info",
    status: "active",
    title: "Recurring item due soon",
    type: "recurring",
  }));
}

function generateDebtAlerts(
  debts: Debt[],
  settings: NotificationSettings,
  now: Date,
) {
  if (!settings.debt_reminder) {
    return [];
  }

  const todayKey = dateKey(now);
  const maxDate = new Date(now);
  maxDate.setDate(maxDate.getDate() + settings.debt_reminder_days);
  const maxKey = dateKey(maxDate);

  return debts
    .filter(
      (debt) =>
        !debt.is_settled && debt.due_date !== null && debt.due_date <= maxKey,
    )
    .slice(0, 5)
    .map<GeneratedAlert>((debt) => ({
      description: `${debt.person_name} ${
        debt.type === "they_owe" ? "owes you" : "is owed"
      } a settlement${debt.due_date! < todayKey ? " that is overdue" : ""}.`,
      id: `debt-${debt.id}`,
      severity: debt.due_date! < todayKey ? "warning" : "info",
      status: "active",
      title: "Debt reminder",
      type: "debt",
    }));
}

function generateLowBalanceAlerts(
  loans: Array<LoanAnalytics & { progress?: LoanProgress }>,
  settings: NotificationSettings,
) {
  if (!settings.low_balance_alert) {
    return [];
  }

  return loans
    .filter((loan) => loan.is_active && loan.low_balance_alert)
    .slice(0, 5)
    .map<GeneratedAlert>((loan) => ({
      description: `${loan.accounts?.name ?? "Linked account"} may not have enough balance for ${loan.name}.`,
      id: `low-balance-${loan.id}`,
      severity: "critical",
      status: "active",
      title: "Low balance warning",
      type: "low_balance",
    }));
}

function generateSavingsMilestoneAlerts(
  goals: Goal[],
  settings: NotificationSettings,
) {
  if (!settings.savings_milestone_alert) {
    return [];
  }

  return goals
    .filter((goal) => goal.is_achieved)
    .slice(0, 5)
    .map<GeneratedAlert>((goal) => ({
      description: `${goal.name} has reached its savings target.`,
      id: `savings-milestone-${goal.id}`,
      severity: "info",
      status: "active",
      title: "Savings goal achieved",
      type: "savings_milestone",
    }));
}

function generateLoanMilestoneAlerts(
  loans: Array<LoanAnalytics & { progress?: LoanProgress }>,
  settings: NotificationSettings,
) {
  if (!settings.loan_milestone_alert) {
    return [];
  }

  return loans
    .filter(
      (loan) =>
        !loan.is_active || (loan.progress?.percent ?? loan.percent_paid) >= 90,
    )
    .slice(0, 5)
    .map<GeneratedAlert>((loan) => ({
      description: !loan.is_active
        ? `${loan.name} is marked closed.`
        : `${loan.name} is ${Math.round(loan.progress?.percent ?? loan.percent_paid)}% repaid.`,
      id: `loan-milestone-${loan.id}`,
      severity: "info",
      status: "active",
      title: "Loan milestone",
      type: "loan_milestone",
    }));
}

function severityRank(severity: GeneratedAlert["severity"]) {
  return severity === "critical" ? 3 : severity === "warning" ? 2 : 1;
}

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}
