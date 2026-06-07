import {
  createAccountAction,
  softDeleteAccountAction,
  updateAccountAction,
} from "@/features/accounts/server/actions";
import {
  createBudgetAction,
  setBudgetActiveAction,
  softDeleteBudgetAction,
  updateBudgetAction,
} from "@/features/budgets/server/actions";
import {
  createCategoryAction,
  softDeleteCategoryAction,
  updateCategoryAction,
} from "@/features/categories/server/actions";
import {
  archiveDebtAction,
  createDebtAction,
  recordDebtEventAction,
  updateDebtAction,
} from "@/features/debts/server/actions";
import {
  createGoalAction,
  deleteGoalAction,
  setGoalAchievedAction,
  updateGoalAction,
} from "@/features/goals/server/actions";
import { updateNotificationSettingsAction } from "@/features/insights/server/actions";
import {
  createLoanAction,
  recordLoanPaymentAction,
  setLoanActiveAction,
  updateLoanAction,
} from "@/features/loans/server/actions";
import {
  createProjectAction,
  deleteProjectAction,
  setProjectActiveAction,
  updateProjectAction,
} from "@/features/projects/server/actions";
import {
  createRecurringRuleAction,
  deactivateRecurringRuleAction,
  updateRecurringRuleAction,
} from "@/features/recurring/server/actions";
import {
  confirmScheduledEventPlainAction,
  deactivateDeviceTokenAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
  rescheduleScheduledEventPlainAction,
  retryNotificationAction,
  skipScheduledEventPlainAction,
} from "@/features/scheduler/server/actions";
import {
  cancelSubscriptionAction,
  createSubscriptionAction,
  setSubscriptionActiveAction,
  updateSubscriptionAction,
} from "@/features/subscriptions/server/actions";
import {
  createTransactionAction,
  deleteTransactionAction,
  updateTransactionAction,
} from "@/features/transactions/server/actions";
import {
  createWishlistItemAction,
  deleteWishlistItemAction,
  setWishlistPurchasedAction,
  updateWishlistItemAction,
} from "@/features/wishlist/server/actions";

import type { ActionState } from "@/lib/actions/state";

type StatefulAction = (
  previousState: ActionState,
  formData: FormData,
) => Promise<ActionState>;
type PlainAction = (formData: FormData) => Promise<void>;

type RegistryEntry =
  | { fn: StatefulAction; type: "stateful" }
  | { fn: PlainAction; type: "plain" };

export const ACTION_REGISTRY: Record<string, RegistryEntry> = {
  createAccountAction: { fn: createAccountAction, type: "stateful" },
  updateAccountAction: { fn: updateAccountAction, type: "stateful" },
  softDeleteAccountAction: { fn: softDeleteAccountAction, type: "plain" },
  createBudgetAction: { fn: createBudgetAction, type: "stateful" },
  updateBudgetAction: { fn: updateBudgetAction, type: "stateful" },
  softDeleteBudgetAction: { fn: softDeleteBudgetAction, type: "plain" },
  setBudgetActiveAction: { fn: setBudgetActiveAction, type: "plain" },
  createCategoryAction: { fn: createCategoryAction, type: "stateful" },
  updateCategoryAction: { fn: updateCategoryAction, type: "stateful" },
  softDeleteCategoryAction: { fn: softDeleteCategoryAction, type: "plain" },
  createDebtAction: { fn: createDebtAction, type: "stateful" },
  updateDebtAction: { fn: updateDebtAction, type: "stateful" },
  archiveDebtAction: { fn: archiveDebtAction, type: "plain" },
  recordDebtEventAction: { fn: recordDebtEventAction, type: "stateful" },
  createGoalAction: { fn: createGoalAction, type: "stateful" },
  updateGoalAction: { fn: updateGoalAction, type: "stateful" },
  deleteGoalAction: { fn: deleteGoalAction, type: "plain" },
  setGoalAchievedAction: { fn: setGoalAchievedAction, type: "plain" },
  updateNotificationSettingsAction: {
    fn: updateNotificationSettingsAction,
    type: "stateful",
  },
  createLoanAction: { fn: createLoanAction, type: "stateful" },
  updateLoanAction: { fn: updateLoanAction, type: "stateful" },
  setLoanActiveAction: { fn: setLoanActiveAction, type: "plain" },
  recordLoanPaymentAction: { fn: recordLoanPaymentAction, type: "stateful" },
  createProjectAction: { fn: createProjectAction, type: "stateful" },
  updateProjectAction: { fn: updateProjectAction, type: "stateful" },
  deleteProjectAction: { fn: deleteProjectAction, type: "plain" },
  setProjectActiveAction: { fn: setProjectActiveAction, type: "plain" },
  createRecurringRuleAction: {
    fn: createRecurringRuleAction,
    type: "stateful",
  },
  updateRecurringRuleAction: {
    fn: updateRecurringRuleAction,
    type: "stateful",
  },
  deactivateRecurringRuleAction: {
    fn: deactivateRecurringRuleAction,
    type: "plain",
  },
  confirmScheduledEventPlainAction: {
    fn: confirmScheduledEventPlainAction,
    type: "plain",
  },
  deactivateDeviceTokenAction: {
    fn: deactivateDeviceTokenAction,
    type: "plain",
  },
  skipScheduledEventPlainAction: {
    fn: skipScheduledEventPlainAction,
    type: "plain",
  },
  rescheduleScheduledEventPlainAction: {
    fn: rescheduleScheduledEventPlainAction,
    type: "plain",
  },
  markNotificationReadAction: {
    fn: markNotificationReadAction,
    type: "plain",
  },
  markAllNotificationsReadAction: {
    fn: markAllNotificationsReadAction,
    type: "plain",
  },
  retryNotificationAction: {
    fn: retryNotificationAction,
    type: "plain",
  },
  createSubscriptionAction: {
    fn: createSubscriptionAction,
    type: "stateful",
  },
  updateSubscriptionAction: {
    fn: updateSubscriptionAction,
    type: "stateful",
  },
  setSubscriptionActiveAction: {
    fn: setSubscriptionActiveAction,
    type: "plain",
  },
  cancelSubscriptionAction: {
    fn: cancelSubscriptionAction,
    type: "plain",
  },
  createTransactionAction: {
    fn: createTransactionAction,
    type: "stateful",
  },
  updateTransactionAction: {
    fn: updateTransactionAction,
    type: "stateful",
  },
  deleteTransactionAction: { fn: deleteTransactionAction, type: "plain" },
  createWishlistItemAction: {
    fn: createWishlistItemAction,
    type: "stateful",
  },
  updateWishlistItemAction: {
    fn: updateWishlistItemAction,
    type: "stateful",
  },
  deleteWishlistItemAction: { fn: deleteWishlistItemAction, type: "plain" },
  setWishlistPurchasedAction: {
    fn: setWishlistPurchasedAction,
    type: "plain",
  },
};
