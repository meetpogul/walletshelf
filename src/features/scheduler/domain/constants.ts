export const SCHEDULE_KINDS = [
  "standard",
  "loan",
  "subscription",
  "debt",
  "notification_only",
] as const;

export const AMOUNT_TYPES = ["fixed", "variable"] as const;

export const LEDGER_ACTIONS = ["auto_post", "manual_approval", "none"] as const;

export const SCHEDULED_EVENT_STATUSES = [
  "pending",
  "confirmed",
  "skipped",
  "overdue",
  "auto_posted",
  "rescheduled",
] as const;

export const NOTIFICATION_TYPES = [
  "loan_emi",
  "debt_repayment",
  "subscription_renewal",
  "recurring_bill",
  "interest_accrual",
  "overdue",
  "info",
] as const;

export const NOTIFICATION_STATUSES = [
  "pending",
  "sent",
  "delivered",
  "failed",
] as const;

export const RELATED_ENTITY_TYPES = [
  "loan",
  "debt",
  "subscription",
  "recurring_rule",
] as const;

export const DEVICE_TYPES = ["android", "ios", "web"] as const;
