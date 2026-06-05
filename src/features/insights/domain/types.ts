export type ScoreBand = "needs_attention" | "fair" | "good" | "excellent";

export type HealthScoreBreakdown = {
  key: "savings_rate" | "budget" | "debt" | "emergency_fund";
  label: string;
  score: number;
  description: string;
};

export type FinancialHealthScore = {
  user_id: string | null;
  totalScore: number;
  band: ScoreBand;
  summary: string;
  monthlyIncome: number;
  monthlyExpense: number;
  totalMonthlyEmi: number;
  totalSaved: number;
  breakdown: HealthScoreBreakdown[];
};

export type InsightTrendPoint = {
  key: string;
  label: string;
  income: number;
  expense: number;
  savings: number;
};

export type TrendDirection = "up" | "down" | "flat" | "new";

export type TrendInsight = {
  label: string;
  value: number;
  direction: TrendDirection;
  message: string;
};

export type CategoryInsight = {
  categoryId: string | null;
  label: string;
  amount: number;
  percent: number;
};

export type MonthlyReport = {
  monthLabel: string;
  income: number;
  expense: number;
  savings: number;
  savingsRate: number;
  topCategories: CategoryInsight[];
};

export type AlertSeverity = "info" | "warning" | "critical";

export type GeneratedAlert = {
  id: string;
  type:
    | "budget"
    | "daily_limit"
    | "debt"
    | "emi"
    | "large_transaction"
    | "loan_milestone"
    | "low_balance"
    | "recurring"
    | "savings_milestone";
  title: string;
  description: string;
  severity: AlertSeverity;
  status: "active";
};

export type NotificationSettings = {
  id: string;
  user_id: string;
  emi_reminder: boolean;
  emi_reminder_days: number;
  low_balance_alert: boolean;
  budget_alert: boolean;
  budget_alert_threshold: number;
  large_transaction_alert: boolean;
  large_transaction_amount: number | null;
  recurring_reminder: boolean;
  recurring_reminder_days: number;
  debt_reminder: boolean;
  debt_reminder_days: number;
  savings_milestone_alert: boolean;
  loan_milestone_alert: boolean;
  weekly_digest: boolean;
  monthly_report: boolean;
  daily_limit_alert: boolean;
  created_at: string;
  updated_at: string;
};

export type InsightsOverview = {
  health: FinancialHealthScore;
  report: MonthlyReport;
  alerts: GeneratedAlert[];
  trendPoints: InsightTrendPoint[];
  trendInsights: TrendInsight[];
  settings: NotificationSettings | null;
};

export type HealthScoreRow = {
  user_id?: string | null;
  savings_rate_score?: number | string | null;
  budget_score?: number | string | null;
  debt_score?: number | string | null;
  emergency_fund_score?: number | string | null;
  total_score?: number | string | null;
  monthly_income?: number | string | null;
  monthly_expense?: number | string | null;
  total_monthly_emi?: number | string | null;
  total_saved?: number | string | null;
};

export type EmiReminderRow = {
  loan_id?: string | null;
  loan_name?: string | null;
  lender_name?: string | null;
  emi_amount?: number | string | null;
  next_emi_date?: string | null;
  days_until_emi?: number | string | null;
  insufficient_balance?: boolean | null;
  low_balance_warning?: boolean | null;
};
