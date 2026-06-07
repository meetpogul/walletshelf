export const BILLING_CYCLES = [
  "weekly",
  "monthly",
  "quarterly",
  "yearly",
  "custom",
] as const;

export const BILLING_CYCLE_LABELS: Record<
  (typeof BILLING_CYCLES)[number],
  string
> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  weekly: "Weekly",
  yearly: "Yearly",
  custom: "Custom interval",
};

export const FOREIGN_CURRENCIES = ["USD", "CAD", "EUR"] as const;

export const SUBSCRIPTION_STATUS_LABELS = {
  active: "Active",
  cancelled: "Cancelled",
  paused: "Paused",
} as const;
