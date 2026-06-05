import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// Stub Next.js / Node server-only guard so Vitest (jsdom) doesn't reject it.
vi.mock("server-only", () => ({}));

vi.mock("@/lib/actions/use-action-invalidation", () => ({
  useActionInvalidation: vi.fn(),
}));

// Mock per-feature server actions so component tests never touch Supabase.
vi.mock("@/features/transactions/server/actions", () => ({
  createTransactionAction: vi.fn(),
  deleteTransactionAction: vi.fn(),
  updateTransactionAction: vi.fn(),
}));

vi.mock("@/features/accounts/server/actions", () => ({
  createAccountAction: vi.fn(),
  softDeleteAccountAction: vi.fn(),
  updateAccountAction: vi.fn(),
}));

vi.mock("@/features/categories/server/actions", () => ({
  createCategoryAction: vi.fn(),
  softDeleteCategoryAction: vi.fn(),
  updateCategoryAction: vi.fn(),
}));

vi.mock("@/features/budgets/server/actions", () => ({
  createBudgetAction: vi.fn(),
  setBudgetActiveAction: vi.fn(),
  softDeleteBudgetAction: vi.fn(),
  updateBudgetAction: vi.fn(),
}));

vi.mock("@/features/recurring/server/actions", () => ({
  createRecurringRuleAction: vi.fn(),
  deactivateRecurringRuleAction: vi.fn(),
  executeRecurringRuleAction: vi.fn(),
  updateRecurringRuleAction: vi.fn(),
}));

vi.mock("@/features/goals/server/actions", () => ({
  createGoalAction: vi.fn(),
  deleteGoalAction: vi.fn(),
  setGoalAchievedAction: vi.fn(),
  updateGoalAction: vi.fn(),
}));

vi.mock("@/features/wishlist/server/actions", () => ({
  createWishlistItemAction: vi.fn(),
  deleteWishlistItemAction: vi.fn(),
  setWishlistPurchasedAction: vi.fn(),
  updateWishlistItemAction: vi.fn(),
}));

vi.mock("@/features/projects/server/actions", () => ({
  createProjectAction: vi.fn(),
  deleteProjectAction: vi.fn(),
  setProjectActiveAction: vi.fn(),
  updateProjectAction: vi.fn(),
}));

vi.mock("@/features/loans/server/actions", () => ({
  createLoanAction: vi.fn(),
  recordLoanPaymentAction: vi.fn(),
  setLoanActiveAction: vi.fn(),
  updateLoanAction: vi.fn(),
}));

vi.mock("@/features/debts/server/actions", () => ({
  createDebtAction: vi.fn(),
  deleteDebtAction: vi.fn(),
  setDebtSettledAction: vi.fn(),
  updateDebtAction: vi.fn(),
}));

vi.mock("@/features/subscriptions/server/actions", () => ({
  createSubscriptionAction: vi.fn(),
  deleteSubscriptionAction: vi.fn(),
  renewSubscriptionAction: vi.fn(),
  setSubscriptionActiveAction: vi.fn(),
  updateSubscriptionAction: vi.fn(),
}));

vi.mock("@/features/insights/server/actions", () => ({
  updateNotificationSettingsAction: vi.fn(),
}));

vi.mock("@/features/auth/server/actions", () => ({
  signInOrSignUpAction: vi.fn(),
  signOutAction: vi.fn(),
}));
