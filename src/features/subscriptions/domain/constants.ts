export const BILLING_CYCLES = [
  "weekly",
  "monthly",
  "quarterly",
  "yearly",
] as const;

export const BILLING_CYCLE_LABELS: Record<
  (typeof BILLING_CYCLES)[number],
  string
> = {
  monthly: "Monthly",
  quarterly: "Quarterly",
  weekly: "Weekly",
  yearly: "Yearly",
};

export const SUBSCRIPTION_STATUS_LABELS = {
  active: "Active",
  paused: "Paused",
} as const;
