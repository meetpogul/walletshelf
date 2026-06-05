import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  actionStateMock,
  resetActionState,
} from "@/test/mock-use-action-state";

import type {
  FinancialHealthScore,
  GeneratedAlert,
  InsightTrendPoint,
  MonthlyReport,
  NotificationSettings,
  TrendInsight,
} from "../../domain/types";

vi.mock("react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react")>();

  return {
    ...actual,
    useActionState: vi.fn(() => [
      actionStateMock.state,
      actionStateMock.formAction,
      actionStateMock.pending,
    ]),
  };
});

import { FinancialHealth } from "../financial-health";
import { InsightsDashboard } from "../insights-dashboard";
import { InsightsTrends } from "../insights-trends";
import { MonthlyReportCard } from "../monthly-report";
import { NotificationSettingsFormContainer } from "../notification-settings-form";
import { NotificationsList } from "../notifications-list";

const health: FinancialHealthScore = {
  band: "good",
  breakdown: [
    {
      description: "Income kept after monthly spending.",
      key: "savings_rate",
      label: "Savings rate",
      score: 20,
    },
    {
      description: "Active budgets staying within limit.",
      key: "budget",
      label: "Budget control",
      score: 18,
    },
    {
      description: "Monthly EMI pressure against income.",
      key: "debt",
      label: "Debt comfort",
      score: 25,
    },
    {
      description: "Saved amount compared with monthly expenses.",
      key: "emergency_fund",
      label: "Emergency fund",
      score: 10,
    },
  ],
  monthlyExpense: 800,
  monthlyIncome: 2000,
  summary: "Your money flow looks steady. Keep the pattern going.",
  totalMonthlyEmi: 100,
  totalSaved: 1200,
  totalScore: 73,
  user_id: "user-1",
};

const report: MonthlyReport = {
  expense: 800,
  income: 2000,
  monthLabel: "May 2026",
  savings: 1200,
  savingsRate: 60,
  topCategories: [
    {
      amount: 500,
      categoryId: "food",
      label: "Food",
      percent: 63,
    },
  ],
};

const alert: GeneratedAlert = {
  description: "Food is over budget.",
  id: "alert-1",
  severity: "warning",
  status: "active",
  title: "Budget needs attention",
  type: "budget",
};

const trendPoints: InsightTrendPoint[] = [
  { expense: 300, income: 1000, key: "2026-04", label: "Apr", savings: 700 },
  { expense: 500, income: 1200, key: "2026-05", label: "May", savings: 700 },
];

const trendInsights: TrendInsight[] = [
  {
    direction: "up",
    label: "Spending trend",
    message: "67% higher than last month.",
    value: 500,
  },
  {
    direction: "down",
    label: "Income trend",
    message: "10% lower than last month.",
    value: 1200,
  },
  {
    direction: "flat",
    label: "Savings trend",
    message: "About the same as last month.",
    value: 700,
  },
];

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

describe("insights components", () => {
  beforeEach(() => {
    resetActionState();
  });

  it("renders financial health score and breakdown", () => {
    render(<FinancialHealth health={health} />);

    expect(screen.getByText("73")).toBeVisible();
    expect(screen.getByText("Good")).toBeVisible();
    expect(screen.getByText("Savings rate")).toBeVisible();
    expect(screen.getByText("20/25")).toBeVisible();
    expect(screen.getAllByRole("progressbar")).toHaveLength(4);
  });

  it("renders monthly report populated and empty category states", () => {
    const { unmount } = render(
      <MonthlyReportCard
        report={{
          ...report,
          topCategories: [
            ...report.topCategories,
            {
              amount: 300,
              categoryId: null,
              label: "Uncategorized",
              percent: 37,
            },
          ],
        }}
      />,
    );

    expect(screen.getByText("Monthly report")).toBeVisible();
    expect(screen.getByText("May 2026")).toBeVisible();
    expect(screen.getByText("Savings rate")).toBeVisible();
    expect(screen.getByText("Food")).toBeVisible();
    expect(screen.getByText("Uncategorized")).toBeVisible();
    expect(screen.getByLabelText("Food category share")).toBeVisible();
    unmount();

    render(<MonthlyReportCard report={{ ...report, topCategories: [] }} />);
    expect(screen.getByText("No category spend")).toBeVisible();
  });

  it("renders notification empty state and alert severity", () => {
    const { unmount } = render(<NotificationsList alerts={[]} />);
    expect(screen.getByText("All clear")).toBeVisible();
    unmount();

    render(<NotificationsList alerts={[alert]} />);
    expect(screen.getByText("Budget needs attention")).toBeVisible();
    expect(screen.getByText("warning")).toBeVisible();
  });

  it("renders minimal trend bars and empty trend state", () => {
    const { unmount } = render(
      <InsightsTrends insights={trendInsights} points={trendPoints} />,
    );
    expect(screen.getByText("Spending trend")).toBeVisible();
    expect(screen.getByText("Income trend")).toBeVisible();
    expect(screen.getByText("67% higher than last month.")).toBeVisible();
    expect(screen.getByLabelText("May spending trend")).toBeVisible();
    unmount();

    render(
      <InsightsTrends
        insights={trendInsights}
        points={[{ ...trendPoints[0]!, expense: 0, income: 0, savings: 0 }]}
      />,
    );
    expect(screen.getByText("No trends yet")).toBeVisible();
  });

  it("renders notification settings defaults and submits through action state", async () => {
    const user = userEvent.setup();
    render(
      <NotificationSettingsFormContainer
        settings={{ ...settings, large_transaction_amount: null }}
      />,
    );

    expect(screen.getByLabelText("Budget alerts")).toBeChecked();
    expect(screen.getByLabelText("Budget threshold")).toHaveValue(80);
    expect(screen.getByLabelText("Large transaction")).toHaveValue(5000);

    await user.click(screen.getByRole("button", { name: /save settings/i }));

    expect(actionStateMock.formAction).toHaveBeenCalledOnce();
  });

  it("renders settings validation and unavailable states", () => {
    resetActionState({
      fieldErrors: { budget_alert_threshold: "Enter a smaller value." },
      message: "Check the highlighted fields.",
      ok: false,
    });
    actionStateMock.pending = true;
    const { unmount } = render(
      <NotificationSettingsFormContainer settings={settings} />,
    );

    expect(screen.getByText("Enter a smaller value.")).toBeVisible();
    expect(screen.getByText("Check the highlighted fields.")).toBeVisible();
    expect(screen.getByRole("button", { name: /saving/i })).toBeDisabled();
    unmount();

    render(<NotificationSettingsFormContainer settings={null} />);
    expect(screen.getByText("Notification settings unavailable")).toBeVisible();
  });

  it("renders the full insights dashboard composition", () => {
    render(
      <InsightsDashboard
        overview={{
          alerts: [alert],
          health,
          report,
          settings,
          trendInsights,
          trendPoints,
        }}
      />,
    );

    expect(screen.getByRole("heading", { name: "Insights" })).toBeVisible();
    expect(screen.getByText("Notification settings")).toBeVisible();
  });
});
