export const DEBT_TYPES = ["i_owe", "they_owe"] as const;

export const DEBT_TYPE_LABELS: Record<(typeof DEBT_TYPES)[number], string> = {
  i_owe: "I owe",
  they_owe: "They owe",
};

export const DEBT_STATUS_LABELS = {
  open: "Open",
  settled: "Settled",
} as const;
