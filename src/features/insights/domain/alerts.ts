import {
  formatCurrency,
  formatDate,
} from "@/features/transactions/domain/format";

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
    .map<GeneratedAlert>((budget) => {
      const { percentUsed, remaining, spent } = budget.usage;
      const name = budget.categories?.name ?? "overall spending";
      const isOver = percentUsed >= 100;

      return {
        description: `${formatCurrency(spent)} of ${formatCurrency(budget.amount)} spent. ${
          remaining < 0
            ? `${formatCurrency(-remaining)} over.`
            : `${formatCurrency(remaining)} left.`
        }`,
        id: `budget-${budget.id}`,
        severity: isOver ? "critical" : "warning",
        status: "active",
        title: isOver
          ? `Budget used up: ${name}`
          : `${Math.round(percentUsed)}% of budget used: ${name}`,
        type: "budget",
      };
    });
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
      description: `${formatCurrency(transaction.amount)} to ${transaction.merchant_name ?? transaction.note ?? "Transaction"} on ${formatDate(transaction.date)}, above your ${formatCurrency(settings.large_transaction_amount!)} alert.`,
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
      description: `You have spent ${formatCurrency(dailyExpense)} today. Your daily limit is ${formatCurrency(dailyLimit)}.`,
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

  return reminders.map<GeneratedAlert>((reminder) => {
    const days = Number(reminder.days_until_emi ?? 0);
    const short = Boolean(
      reminder.insufficient_balance || reminder.low_balance_warning,
    );
    const amount = Number(reminder.emi_amount ?? 0);
    const count = `${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"}`;
    const when =
      days < 0
        ? `was due ${count} ago`
        : days === 0
          ? "is due today"
          : `is due in ${count}`;

    return {
      description: [
        `${reminder.loan_name ?? "Loan"} EMI${amount > 0 ? ` of ${formatCurrency(amount)}` : ""} ${when}.`,
        short ? "The linked account may not have enough money." : "",
      ]
        .filter(Boolean)
        .join(" "),
      id: `emi-${reminder.loan_id ?? reminder.loan_name ?? "loan"}`,
      severity: short || days < 0 ? "critical" : "info",
      status: "active",
      title: days < 0 ? "EMI overdue" : "Upcoming EMI",
      type: "emi",
    };
  });
}

function generateRecurringAlerts(
  rules: RecurringRule[],
  settings: NotificationSettings,
) {
  if (!settings.recurring_reminder) {
    return [];
  }

  return rules.slice(0, 5).map<GeneratedAlert>((rule) => ({
    description: `${rule.name || rule.note || "Recurring transaction"}${rule.amount ? ` of ${formatCurrency(rule.amount)}` : ""} is due on ${formatDate(rule.next_due_date)}.`,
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
      description: `${
        debt.type === "they_owe"
          ? `${debt.person_name} owes you`
          : `You owe ${debt.person_name}`
      } money. ${debt.due_date! < todayKey ? "It is overdue since" : "Due"} ${formatDate(debt.due_date!)}.`,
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
      description: `${loan.accounts?.name ?? "Linked account"}${loan.linked_account_balance === null || loan.linked_account_balance === undefined ? "" : ` has ${formatCurrency(loan.linked_account_balance)}, which`} may not cover ${loan.name}. Add money before the due date.`,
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
        ? `${loan.name} is closed. No more payments are due.`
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
