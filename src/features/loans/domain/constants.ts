export const LOAN_TYPES = [
  "home",
  "car",
  "personal",
  "education",
  "business",
  "gold",
  "other",
] as const;

export const LOAN_TYPE_LABELS: Record<(typeof LOAN_TYPES)[number], string> = {
  business: "Business",
  car: "Car",
  education: "Education",
  gold: "Gold",
  home: "Home",
  other: "Other",
  personal: "Personal",
};

export const INTEREST_TYPES = ["reducing", "flat"] as const;

export const LOAN_KINDS = ["bank", "informal"] as const;
export const LOAN_KIND_LABELS = {
  bank: "Bank loan",
  informal: "Informal loan",
} as const;

export const INFORMAL_LOAN_MODES = [
  "no_interest",
  "flat_interest",
  "interest_only",
  "reducing_balance",
] as const;
export const INFORMAL_LOAN_MODE_LABELS = {
  no_interest: "No interest",
  flat_interest: "Flat interest",
  interest_only: "Interest only",
  reducing_balance: "Reducing balance",
} as const;

export const LOAN_PENALTY_TYPES = ["flat_fee", "compounding"] as const;
export const LOAN_PENALTY_TYPE_LABELS = {
  flat_fee: "Flat fee",
  compounding: "Compounding",
} as const;

export const LOAN_LEDGER_ACTIONS = ["manual_approval", "auto_post"] as const;

export const INTEREST_TYPE_LABELS: Record<
  (typeof INTEREST_TYPES)[number],
  string
> = {
  flat: "Flat",
  reducing: "Reducing",
};

export const LOAN_PAYMENT_TYPES = [
  "emi",
  "interest_only",
  "extra",
  "partial",
  "foreclosure",
] as const;

export const LOAN_PAYMENT_TYPE_LABELS: Record<
  (typeof LOAN_PAYMENT_TYPES)[number],
  string
> = {
  emi: "EMI",
  extra: "Extra",
  foreclosure: "Foreclosure",
  interest_only: "Interest only",
  partial: "Partial",
};

export const LOAN_STATUS_LABELS = {
  active: "Active",
  closed: "Closed",
  foreclosed: "Foreclosed",
} as const;

export const LOAN_PROGRESS_COMPLETE = 100;
