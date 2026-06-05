export const APP_ROUTES = {
  accounts: "/accounts",
  advancedFinance: "/advanced-finance",
  budgets: "/budgets",
  categories: "/categories",
  dashboard: "/",
  insights: "/insights",
  login: "/auth/login",
  planning: "/planning",
  recurring: "/recurring",
  settings: "/settings",
  transactions: "/transactions",
} as const;

export const FINANCE_REVALIDATION_PATHS = [
  APP_ROUTES.dashboard,
  APP_ROUTES.transactions,
  APP_ROUTES.accounts,
  APP_ROUTES.advancedFinance,
  APP_ROUTES.budgets,
  APP_ROUTES.insights,
  APP_ROUTES.planning,
  APP_ROUTES.recurring,
  APP_ROUTES.categories,
] as const;
