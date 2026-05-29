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
} as const;

export const LOAN_PROGRESS_COMPLETE = 100;
