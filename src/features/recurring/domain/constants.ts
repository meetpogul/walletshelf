export const RECURRING_FREQUENCIES = [
  "daily",
  "weekly",
  "biweekly",
  "monthly",
  "quarterly",
  "yearly",
  "custom",
] as const;

export const RECURRING_FREQUENCY_LABELS: Record<
  (typeof RECURRING_FREQUENCIES)[number],
  string
> = {
  daily: "Daily",
  weekly: "Weekly",
  biweekly: "Every 2 weeks",
  monthly: "Monthly",
  quarterly: "Quarterly",
  yearly: "Yearly",
  custom: "Custom interval",
};

export const SCHEDULE_AMOUNT_TYPES = ["fixed", "variable"] as const;

export const SCHEDULE_LEDGER_ACTIONS = [
  "manual_approval",
  "auto_post",
] as const;

export const SCHEDULE_KINDS = ["standard", "notification_only"] as const;
