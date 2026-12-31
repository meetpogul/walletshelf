import { describe, expect, it } from "vitest";

import { generateAlerts } from "../alerts";

import {
  settings,
  budget,
  transaction,
  recurringRule,
  debt,
  goal,
  loan,
} from "./alerts.fixtures";

describe("generateAlerts", () => {
  it("says an EMI whose date has gone by is overdue", () => {
    const [alert] = generateAlerts({
      budgets: [],
      dailyExpense: 0,
      dailyLimit: 0,
      debts: [],
      emiReminders: [{ days_until_emi: -970, loan_name: "Car loan" }],
      now: new Date("2026-12-31T00:00:00Z"),
      recurringRules: [],
      settings,
      transactions: [],
    });

    expect(alert.title).toBe("EMI overdue");
    expect(alert.description).toBe("Car loan EMI was due 970 days ago.");
  });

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
    expect(alerts[0]?.title).toContain("overall spending");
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
    ).toContain("You owe");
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
    expect(alerts[1]?.description).toContain("is due today");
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
