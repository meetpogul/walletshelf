import type { HealthScoreBreakdown, ScoreBand } from "./types";

export const SCORE_BAND_LABELS: Record<ScoreBand, string> = {
  needs_attention: "Needs attention",
  fair: "Fair",
  good: "Good",
  excellent: "Excellent",
};

export const SCORE_BAND_SUMMARIES: Record<ScoreBand, string> = {
  needs_attention: "Focus on one spending or savings habit this month.",
  fair: "A few small adjustments can improve your monthly position.",
  good: "Your money flow looks steady. Keep the pattern going.",
  excellent: "Strong month. Savings and commitments are well balanced.",
};

export const HEALTH_BREAKDOWN_LABELS: Record<
  HealthScoreBreakdown["key"],
  string
> = {
  budget: "Budget control",
  debt: "Debt comfort",
  emergency_fund: "Emergency fund",
  savings_rate: "Savings rate",
};

export const HEALTH_BREAKDOWN_DESCRIPTIONS: Record<
  HealthScoreBreakdown["key"],
  string
> = {
  budget: "Active budgets staying within limit.",
  debt: "Monthly EMI pressure against income.",
  emergency_fund: "Saved amount compared with monthly expenses.",
  savings_rate: "Income kept after monthly spending.",
};

export const INSIGHTS_EMPTY_MESSAGES = {
  alerts: "No alerts need attention right now.",
  categories: "No category spending for this month yet.",
  trends: "Add more transactions to see spending trends.",
} as const;

export const NOTIFICATION_THRESHOLD_LIMITS = {
  budget_alert_threshold: { min: 1, max: 100 },
  debt_reminder_days: { min: 0, max: 30 },
  emi_reminder_days: { min: 0, max: 30 },
  large_transaction_amount: { min: 0 },
  recurring_reminder_days: { min: 0, max: 30 },
} as const;

export const DEFAULT_NOTIFICATION_SETTINGS = {
  budget_alert_threshold: 80,
  debt_reminder_days: 3,
  emi_reminder_days: 2,
  large_transaction_amount: 5000,
  recurring_reminder_days: 1,
} as const;
