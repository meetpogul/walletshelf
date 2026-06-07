export const DEBT_TYPES = ["i_owe", "they_owe"] as const;

export const DEBT_TYPE_LABELS: Record<(typeof DEBT_TYPES)[number], string> = {
  i_owe: "I owe",
  they_owe: "They owe",
};

export const DEBT_STATUS_LABELS = {
  open: "Open",
  settled: "Settled",
} as const;

export const DEBT_REPAYMENT_FREQUENCIES = [
  "weekly",
  "monthly",
  "custom",
] as const;

export const DEBT_EVENT_TYPES = [
  "i_gave",
  "they_gave",
  "i_repaid",
  "they_repaid",
  "settlement",
  "interest_accrual",
  "top_up",
  "adjustment",
] as const;

export const DEBT_EVENT_TYPE_LABELS = {
  i_gave: "I gave",
  they_gave: "They gave",
  i_repaid: "I repaid",
  they_repaid: "They repaid",
  settlement: "Settlement",
  interest_accrual: "Interest accrual",
  top_up: "Top-up",
  adjustment: "Adjustment",
} as const;

export const DEBT_INTEREST_MODES = ["simple", "compounding"] as const;
