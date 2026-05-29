import { describe, expect, it } from "vitest";

import { mapEmiReminderRow } from "../alert-row.mapper";
import { mapFinancialHealthRow } from "../financial-health-row.mapper";
import { mapNotificationSettingsRow } from "../notification-settings-row.mapper";

describe("insights row mappers", () => {
  it("maps financial health numeric strings and missing nullable values", () => {
    const health = mapFinancialHealthRow({
      budget_score: "20",
      debt_score: "25",
      emergency_fund_score: null,
      monthly_expense: "800",
      monthly_income: "1200",
      savings_rate_score: "18",
      total_monthly_emi: "100",
      total_saved: "400",
      total_score: "63",
      user_id: "user-1",
    });

    expect(health).toMatchObject({
      monthlyExpense: 800,
      monthlyIncome: 1200,
      totalMonthlyEmi: 100,
      totalSaved: 400,
      totalScore: 63,
      user_id: "user-1",
    });
    expect(health.breakdown[3]?.score).toBe(0);
  });

  it("maps a missing financial health row to a safe default", () => {
    expect(mapFinancialHealthRow(null)).toMatchObject({
      totalScore: 0,
      user_id: null,
    });
  });

  it("maps notification settings and nullable large transaction amount", () => {
    const settings = mapNotificationSettingsRow({
      budget_alert: true,
      budget_alert_threshold: "75",
      created_at: "created",
      daily_limit_alert: false,
      debt_reminder: true,
      debt_reminder_days: "4",
      emi_reminder: true,
      emi_reminder_days: "2",
      id: "settings",
      large_transaction_alert: true,
      large_transaction_amount: null,
      loan_milestone_alert: true,
      low_balance_alert: true,
      monthly_report: true,
      recurring_reminder: true,
      recurring_reminder_days: "1",
      savings_milestone_alert: true,
      updated_at: "updated",
      user_id: "user-1",
      weekly_digest: true,
    });

    expect(settings).toMatchObject({
      budget_alert_threshold: 75,
      daily_limit_alert: false,
      large_transaction_amount: null,
      user_id: "user-1",
    });
    expect(mapNotificationSettingsRow(null)).toBeNull();
    expect(mapNotificationSettingsRow({})).toMatchObject({
      budget_alert: false,
      budget_alert_threshold: 80,
      created_at: "",
      debt_reminder_days: 3,
      emi_reminder_days: 2,
      id: "",
      large_transaction_amount: null,
      recurring_reminder_days: 1,
      updated_at: "",
      user_id: "",
    });
    expect(
      mapNotificationSettingsRow({ large_transaction_amount: "5000" }),
    ).toMatchObject({
      large_transaction_amount: 5000,
    });
  });

  it("maps EMI reminder rows from Supabase view values", () => {
    expect(
      mapEmiReminderRow({
        days_until_emi: "1",
        emi_amount: "1200",
        insufficient_balance: true,
        lender_name: "Bank",
        loan_id: "loan-1",
        loan_name: "Home",
        low_balance_warning: false,
        next_emi_date: "2026-05-27",
      }),
    ).toMatchObject({
      days_until_emi: 1,
      emi_amount: 1200,
      insufficient_balance: true,
      loan_name: "Home",
    });
    expect(mapEmiReminderRow({})).toMatchObject({
      days_until_emi: 0,
      emi_amount: 0,
      lender_name: null,
      loan_id: null,
      loan_name: null,
      next_emi_date: null,
    });
  });
});
