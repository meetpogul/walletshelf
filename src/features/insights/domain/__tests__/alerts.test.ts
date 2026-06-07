import { describe, expect, it } from "vitest";

import { generateAlerts } from "../alerts";

import type { BudgetWithUsage } from "@/features/budgets/domain/types";
import type { Debt } from "@/features/debts/domain/types";
import type { Goal } from "@/features/goals/domain/types";
import type { LoanAnalytics } from "@/features/loans/domain/types";
import type { NotificationSettings } from "../types";
import type { RecurringRule } from "@/features/recurring/domain/types";
import type { Transaction } from "@/features/transactions/domain/types";

const settings: NotificationSettings = {
  budget_alert: true,
  budget_alert_threshold: 80,
  created_at: "created",
  daily_limit_alert: true,
  debt_reminder: true,
  debt_reminder_days: 3,
  emi_reminder: true,
  emi_reminder_days: 2,
  id: "settings",
  large_transaction_alert: true,
  large_transaction_amount: 5000,
  loan_milestone_alert: true,
  low_balance_alert: true,
  monthly_report: true,
  recurring_reminder: true,
  recurring_reminder_days: 1,
  savings_milestone_alert: true,
  updated_at: "updated",
  user_id: "user-1",
  weekly_digest: true,
};

const budget: BudgetWithUsage = {
  amount: 1000,
  categories: {
    color: null,
    icon: null,
    id: "food",
    name: "Food",
    type: "expense",
  },
  category_id: "food",
  created_at: "created",
  deleted_at: null,
  end_date: null,
  id: "budget-1",
  is_active: true,
  period: "monthly",
  start_date: "2026-05-01",
  updated_at: "updated",
  usage: {
    percentUsed: 120,
    remaining: -200,
    spent: 1200,
    status: "alert",
    window: { from: "2026-05-01", to: "2026-05-31" },
  },
  user_id: "user-1",
};

const transaction: Transaction = {
  account_id: "account-1",
  amount: 6000,
  category_id: null,
  created_at: "created",
  date: "2026-05-01",
  deleted_at: null,
  id: "tx-1",
  merchant_name: "Store",
  note: null,
  payment_method: null,
  time: null,
  type: "expense",
  updated_at: "updated",
  user_id: "user-1",
};

const recurringRule: RecurringRule = {
  account_id: "account-1",
  amount: 100,
  category_id: null,
  created_at: "created",
  end_date: null,
  frequency: "monthly",
  id: "rule-1",
  is_active: true,
  next_due_date: "2026-05-02",
  note: "Rent",
  start_date: "2026-01-01",
  type: "expense",
  updated_at: "updated",
  user_id: "user-1",
};

const debt: Debt = {
  amount: 2000,
  created_at: "created",
  due_date: "2026-05-26",
  id: "debt-1",
  is_settled: false,
  note: null,
  person_name: "Amit",
  settled_at: null,
  type: "they_owe",
  updated_at: "updated",
  user_id: "user-1",
};

const goal: Goal = {
  color: null,
  created_at: "created",
  current_amount: 10000,
  deadline: null,
  icon: null,
  id: "goal-1",
  is_achieved: true,
  name: "Emergency fund",
  target_amount: 10000,
  updated_at: "updated",
  user_id: "user-1",
};

const loan: LoanAnalytics = {
  account_id: "account-1",
  accounts: { balance: 500, id: "account-1", name: "Savings", type: "bank" },
  created_at: "created",
  emi_amount: 1000,
  emi_day: 5,
  emi_reminder_days: 2,
  end_date: "2027-01-01",
  estimated_months_to_finish: 1,
  extra_paid: 0,
  id: "loan-1",
  interest_paid: 1000,
  interest_rate: 8,
  interest_type: "reducing",
  is_active: true,
  lender_name: "Bank",
  linked_account_balance: 500,
  loan_type: "personal",
  low_balance_alert: true,
  low_balance_threshold: 1000,
  months_paid: 11,
  months_remaining: 1,
  name: "Home loan",
  next_emi_date: "2026-06-05",
  notes: null,
  outstanding_amount: 900,
  percent_paid: 91,
  principal_amount: 10000,
  principal_paid: 9100,
  projected_finish_date: "2026-07-01",
  start_date: "2026-01-01",
  tenure_months: 12,
  total_interest: 1000,
  total_paid_so_far: 10100,
  total_payable: 11000,
  updated_at: "updated",
  user_id: "user-1",
};

describe("generateAlerts", () => {
  it("returns no alerts without settings", () => {
    expect(
      generateAlerts({
        budgets: [budget],
        dailyExpense: 100,
        dailyLimit: 50,
        debts: [debt],
        emiReminders: [],
        goals: [goal],
        loans: [loan],
        recurringRules: [recurringRule],
        settings: null,
        transactions: [transaction],
      }),
    ).toEqual([]);
  });

  it("generates enabled alerts and orders severe items first", () => {
    const alerts = generateAlerts({
      budgets: [budget],
      dailyExpense: 120,
      dailyLimit: 100,
      debts: [debt],
      emiReminders: [
        {
          days_until_emi: 1,
          insufficient_balance: true,
          loan_id: "loan-1",
          loan_name: "Home loan",
          low_balance_warning: false,
        },
      ],
      goals: [goal],
      loans: [loan],
      now: new Date("2026-05-27T00:00:00.000Z"),
      recurringRules: [recurringRule],
      settings,
      transactions: [transaction],
    });

    expect(alerts.map((alert) => alert.type)).toEqual([
      "budget",
      "emi",
      "low_balance",
      "daily_limit",
      "debt",
      "large_transaction",
      "recurring",
      "savings_milestone",
      "loan_milestone",
    ]);
    expect(alerts[0]?.severity).toBe("critical");
  });

  it("respects disabled notification settings", () => {
    const alerts = generateAlerts({
      budgets: [budget],
      dailyExpense: 120,
      dailyLimit: 100,
      debts: [debt],
      emiReminders: [{ days_until_emi: 1, loan_id: "loan-1" }],
      goals: [goal],
      loans: [loan],
      now: new Date("2026-05-27T00:00:00.000Z"),
      recurringRules: [recurringRule],
      settings: {
        ...settings,
        budget_alert: false,
        daily_limit_alert: false,
        debt_reminder: false,
        emi_reminder: false,
        large_transaction_alert: false,
        loan_milestone_alert: false,
        low_balance_alert: false,
        recurring_reminder: false,
        savings_milestone_alert: false,
      },
      transactions: [transaction],
    });

    expect(alerts).toEqual([]);
  });

  it("skips daily alerts below limit and uses fallback alert copy", () => {
    const alerts = generateAlerts({
      budgets: [
        {
          ...budget,
          categories: null,
          usage: { ...budget.usage, percentUsed: 85 },
        },
      ],
      dailyExpense: 50,
      dailyLimit: 100,
      debts: [{ ...debt, due_date: "2026-06-30" }],
      emiReminders: [
        {
          days_until_emi: 2,
          insufficient_balance: false,
          loan_id: null,
          loan_name: null,
          low_balance_warning: false,
        },
      ],
      goals: [{ ...goal, is_achieved: false }],
      loans: [{ ...loan, low_balance_alert: false, percent_paid: 50 }],
      now: new Date("2026-05-27T00:00:00.000Z"),
      recurringRules: [{ ...recurringRule, note: null }],
      settings: { ...settings, large_transaction_amount: null },
      transactions: [{ ...transaction, merchant_name: null, note: null }],
    });

    expect(alerts.map((alert) => alert.type)).toEqual([
      "budget",
      "emi",
      "recurring",
    ]);
    expect(alerts[0]?.description).toContain("overall spending");
    expect(alerts[1]?.description).toContain("Loan EMI");
    expect(alerts[2]?.description).toContain("Recurring transaction");
  });

  it("generates overdue, low-balance, savings, and loan milestone alerts", () => {
    const alerts = generateAlerts({
      budgets: [],
      dailyExpense: 0,
      dailyLimit: null,
      debts: [debt, { ...debt, due_date: null, id: "no-date" }],
      emiReminders: [],
      goals: [goal],
      loans: [
        loan,
        {
          ...loan,
          id: "closed-loan",
          is_active: false,
          low_balance_alert: false,
        },
      ],
      now: new Date("2026-05-27T00:00:00.000Z"),
      recurringRules: [],
      settings,
      transactions: [],
    });

    expect(alerts.map((alert) => alert.type)).toEqual([
      "low_balance",
      "debt",
      "savings_milestone",
      "loan_milestone",
      "loan_milestone",
    ]);
    expect(
      alerts.find((alert) => alert.type === "debt")?.description,
    ).toContain("overdue");
  });

  it("uses debt, low balance, and loan milestone fallback branches", () => {
    const alerts = generateAlerts({
      budgets: [],
      dailyExpense: 0,
      dailyLimit: null,
      debts: [
        {
          ...debt,
          due_date: "2026-05-28",
          id: "i-owe",
          type: "i_owe",
        },
      ],
      emiReminders: [],
      goals: [],
      loans: [
        {
          ...loan,
          accounts: null,
          id: "fallback-loan",
          progress: {
            displayPercent: 92,
            paidAmount: 9200,
            percent: 92,
            remainingAmount: 800,
            status: "active",
          },
        },
      ],
      now: new Date("2026-05-27T00:00:00.000Z"),
      recurringRules: [],
      settings,
      transactions: [],
    });

    expect(
      alerts.find((alert) => alert.type === "debt")?.description,
    ).toContain("is owed");
    expect(
      alerts.find((alert) => alert.type === "low_balance")?.description,
    ).toContain("Linked account");
    expect(
      alerts.find((alert) => alert.type === "loan_milestone")?.description,
    ).toContain("92% repaid");
  });

  it("uses transaction note and EMI fallback ids when source values are sparse", () => {
    const alerts = generateAlerts({
      budgets: [],
      dailyExpense: 0,
      dailyLimit: null,
      emiReminders: [
        {
          days_until_emi: undefined,
          insufficient_balance: false,
          loan_id: null,
          loan_name: null,
          low_balance_warning: false,
        },
      ],
      recurringRules: [],
      settings,
      transactions: [
        {
          ...transaction,
          merchant_name: null,
          note: "Imported payment",
        },
      ],
    });

    expect(alerts[0]?.id).toBe("large-transaction-tx-1");
    expect(alerts[0]?.description).toContain("Imported payment");
    expect(alerts[1]?.id).toBe("emi-loan");
    expect(alerts[1]?.description).toContain("0 days");
  });

  it("uses the generic transaction fallback for unnamed large transactions", () => {
    const alerts = generateAlerts({
      budgets: [],
      dailyExpense: 0,
      dailyLimit: null,
      emiReminders: [],
      recurringRules: [],
      settings,
      transactions: [
        {
          ...transaction,
          merchant_name: null,
          note: null,
        },
      ],
    });

    expect(alerts[0]?.description).toContain("Transaction");
  });
});
