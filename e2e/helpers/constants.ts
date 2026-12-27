export const TEST_PREFIX = "E2E-TEST-";

export const TEST_ACCOUNT = {
  name: `${TEST_PREFIX}Account`,
  type: "bank" as const,
  balance: "5000",
};

export const TEST_ACCOUNT_2 = {
  name: `${TEST_PREFIX}Account-2`,
  type: "cash" as const,
  balance: "1000",
};

export const TEST_CATEGORY = {
  name: `${TEST_PREFIX}Category`,
  icon: "E2",
  type: "expense" as const,
};

export const TEST_CATEGORY_BOTH = {
  name: `${TEST_PREFIX}Category-Both`,
  icon: "EB",
  type: "both" as const,
};

export const TEST_EXPENSE = {
  amount: "1500",
  merchant: `${TEST_PREFIX}Merchant`,
  note: `${TEST_PREFIX}Note-Expense`,
};

export const TEST_INCOME = {
  amount: "5000",
  merchant: `${TEST_PREFIX}Merchant-Income`,
  note: `${TEST_PREFIX}Note-Income`,
};

export const TEST_BUDGET = {
  amount: "10000",
  period: "monthly" as const,
};

export const TEST_SCHEDULE = {
  amount: "2000",
  note: "E2E-TEST-Schedule-Note",
  frequency: "monthly" as const,
};

export const TEST_GOAL = {
  name: `${TEST_PREFIX}Goal`,
  targetAmount: "50000",
  currentAmount: "10000",
};

export const TEST_LOAN = {
  name: `${TEST_PREFIX}Loan`,
  principalAmount: "200000",
  emiAmount: "5000",
  lenderName: `${TEST_PREFIX}Bank`,
  loanType: "Personal",
};

export const TEST_LOAN_PAYMENT = {
  paymentType: "EMI",
  totalAmount: "5000",
};

export const TEST_DEBT = {
  personName: `${TEST_PREFIX}Person`,
  amount: "3000",
  type: "i_owe" as const,
};

export const TEST_DEBT_THEY_OWE = {
  personName: `${TEST_PREFIX}Borrower`,
  amount: "1500",
  type: "they_owe" as const,
};

export const TEST_PROJECT = {
  name: `${TEST_PREFIX}Project`,
  budget: "25000",
};

export const TEST_SUBSCRIPTION = {
  name: `${TEST_PREFIX}Subscription`,
  amount: "999",
  billingCycle: "monthly",
};

export const TEST_WISHLIST = {
  name: `${TEST_PREFIX}Wishlist-Item`,
  amount: "75000",
  priority: "High",
};

export const ROUTES = {
  dashboard: "/dashboard",
  login: "/auth/login",
  accounts: "/accounts",
  categories: "/categories",
  transactions: "/transactions",
  budgets: "/budgets",
  schedules: "/advanced-finance?section=schedules",
  settings: "/settings",
  planning: "/planning",
  insights: "/insights",
  advancedFinance: "/advanced-finance",
} as const;

export const SELECTORS = {
  submitButton: "button[type='submit']",
  successMessage: "text=Saved. || text=Updated. || text=Transaction saved.",
  errorMessage: "[role='alert']:not(#__next-route-announcer__), form > p",
};
