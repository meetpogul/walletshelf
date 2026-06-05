# Phase 8 — Local-First Writes + Auto Sync

> **Goal:** Writes work offline. The app queues mutations locally and syncs
> them to Supabase when connectivity returns. The user never sees a network
> error — everything just works.
>
> **Effort:** 2–4 weeks · **Risk:** High · **Depends on:** Phase 7
>
> **Ref:** [Architecture](file:///C:/Users/meets/.gemini/antigravity/brain/273120fe-1a1a-4e3b-aef7-117e6863d326/architecture.md)

---

## What This Phase Delivers

| Before (Phase 7)                    | After (Phase 8)                                  |
| ----------------------------------- | ------------------------------------------------ |
| Offline reads ✅, offline writes ❌ | Offline reads ✅, offline writes ✅              |
| No sync engine for mutations        | Push sync: queue → server actions → Supabase     |
| User doesn't know they're offline   | Connectivity bar with pending count              |
| SW serves stale HTML for navigation | SW serves cached app shell (cache-first)         |
| SW ignores API responses            | SW caches API responses (stale-while-revalidate) |
| No background sync                  | SW triggers sync on reconnect                    |

---

## Step 0 — Supabase Schema Migrations (PREREQUISITE)

> [!IMPORTANT]
> Incremental sync requires every table to have `updated_at` and `deleted_at`.
> Several tables are missing these columns. Run these migrations **before**
> any other Phase 8 work.

### SQL Migration: Add missing timestamp columns

```sql
-- ============================================================
-- 1. Add updated_at to tables that are missing it
-- ============================================================

ALTER TABLE categories
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

ALTER TABLE loan_payments
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- ============================================================
-- 2. Add deleted_at to tables that are missing it
-- ============================================================

ALTER TABLE savings_goals
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;

ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;

ALTER TABLE wishlist
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;

ALTER TABLE loans
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;

ALTER TABLE loan_payments
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;

ALTER TABLE debts
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;

ALTER TABLE subscriptions
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;

ALTER TABLE recurring_rules
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz DEFAULT NULL;

-- ============================================================
-- 3. Auto-update updated_at on every UPDATE
-- ============================================================

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to ALL tables
DO $$
DECLARE
  tbl text;
BEGIN
  FOR tbl IN
    SELECT unnest(ARRAY[
      'accounts', 'categories', 'transactions', 'budgets',
      'savings_goals', 'projects', 'wishlist', 'loans',
      'loan_payments', 'debts', 'subscriptions', 'recurring_rules',
      'notification_settings'
    ])
  LOOP
    EXECUTE format(
      'DROP TRIGGER IF EXISTS trg_set_updated_at ON %I; ' ||
      'CREATE TRIGGER trg_set_updated_at BEFORE UPDATE ON %I ' ||
      'FOR EACH ROW EXECUTE FUNCTION set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END;
$$;

-- ============================================================
-- 4. Add indexes for sync queries (WHERE updated_at > ?)
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_accounts_updated_at ON accounts (updated_at);
CREATE INDEX IF NOT EXISTS idx_categories_updated_at ON categories (updated_at);
CREATE INDEX IF NOT EXISTS idx_transactions_updated_at ON transactions (updated_at);
CREATE INDEX IF NOT EXISTS idx_budgets_updated_at ON budgets (updated_at);
CREATE INDEX IF NOT EXISTS idx_savings_goals_updated_at ON savings_goals (updated_at);
CREATE INDEX IF NOT EXISTS idx_projects_updated_at ON projects (updated_at);
CREATE INDEX IF NOT EXISTS idx_wishlist_updated_at ON wishlist (updated_at);
CREATE INDEX IF NOT EXISTS idx_loans_updated_at ON loans (updated_at);
CREATE INDEX IF NOT EXISTS idx_loan_payments_updated_at ON loan_payments (updated_at);
CREATE INDEX IF NOT EXISTS idx_debts_updated_at ON debts (updated_at);
CREATE INDEX IF NOT EXISTS idx_subscriptions_updated_at ON subscriptions (updated_at);
CREATE INDEX IF NOT EXISTS idx_recurring_rules_updated_at ON recurring_rules (updated_at);
CREATE INDEX IF NOT EXISTS idx_notification_settings_updated_at ON notification_settings (updated_at);

-- NOTE: financial_health, emi_reminders, loan_analytics are Supabase VIEWS.
-- They are computed from source tables and do not need migration.
-- profiles table is read-only (daily_limit) — no sync needed.
```

### Update domain types

After migration, add the new fields to the TypeScript types that are missing them:

- [types.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/features/categories/domain/types.ts): Add `updated_at: string`
- [types.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/features/goals/domain/types.ts): Add `deleted_at: string | null`
- [types.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/features/projects/domain/types.ts): Add `deleted_at: string | null`
- [types.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/features/wishlist/domain/types.ts): Add `deleted_at: string | null`
- [types.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/features/loans/domain/types.ts): Add `deleted_at: string | null` to `Loan` and `updated_at`, `deleted_at` to `LoanPayment`
- [types.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/features/debts/domain/types.ts): Add `deleted_at: string | null`
- [types.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/features/subscriptions/domain/types.ts): Add `deleted_at: string | null`
- [types.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/features/recurring/domain/types.ts): Add `deleted_at: string | null`

---

## Step 1 — Mutation Queue Store (30 min)

#### [MODIFY] [config.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/platform/indexed-db/config.ts)

Add `_mutation_queue` store. Bump `DB_VERSION` to `3`:

```ts
_mutation_queue: {
  key: string;
  value: QueuedMutation;
  indexes: {
    "by-created-at": string;
    "by-status": "pending" | "syncing" | "failed";
  };
};

export type QueuedMutation = {
  id: string;
  action: string;                      // Server action name from registry
  actionType: "stateful" | "plain";    // Signature pattern
  payload: Record<string, string>;     // Serialized FormData entries
  invalidateKeys: string[][];          // React Query keys to invalidate
  store: string;                       // IndexedDB store that was updated
  rollbackData: unknown;               // Snapshot for error recovery
  status: "pending" | "syncing" | "failed";
  createdAt: string;
  lastAttemptAt: string | null;
  attempts: number;
  error: string | null;
};
```

**Why `actionType`?** The codebase has two server action signatures:

- `"stateful"`: `(state: ActionState, formData: FormData) → Promise<ActionState>` — used by create/update
- `"plain"`: `(formData: FormData) → void` — used by deletes and toggles

---

## Step 2 — Queue Manager (45 min)

#### [NEW] `src/platform/sync/queue-manager.ts`

```ts
export async function enqueueMutation(mutation: EnqueueInput): Promise<string>;
export async function getPendingMutations(): Promise<QueuedMutation[]>;
export async function markSynced(id: string): Promise<void>;
export async function markFailed(id: string, error: string): Promise<void>;
export async function getPendingCount(): Promise<number>;
export async function rollbackMutation(id: string): Promise<void>;
```

---

## Step 3 — Action Registry (30 min)

#### [NEW] `src/platform/sync/action-registry.ts`

Maps all 42 server actions to their functions and signature types:

```ts
type RegistryEntry = {
  fn: (...args: any[]) => Promise<any>;
  type: "stateful" | "plain";
};

export const ACTION_REGISTRY: Record<string, RegistryEntry> = {
  // Accounts (3 actions)
  createAccountAction: { fn: createAccountAction, type: "stateful" },
  updateAccountAction: { fn: updateAccountAction, type: "stateful" },
  softDeleteAccountAction: { fn: softDeleteAccountAction, type: "plain" },

  // Categories (3)
  createCategoryAction: { fn: createCategoryAction, type: "stateful" },
  updateCategoryAction: { fn: updateCategoryAction, type: "stateful" },
  softDeleteCategoryAction: { fn: softDeleteCategoryAction, type: "plain" },

  // Transactions (3)
  createTransactionAction: { fn: createTransactionAction, type: "stateful" },
  updateTransactionAction: { fn: updateTransactionAction, type: "stateful" },
  deleteTransactionAction: { fn: deleteTransactionAction, type: "plain" },

  // Budgets (4)
  createBudgetAction: { fn: createBudgetAction, type: "stateful" },
  updateBudgetAction: { fn: updateBudgetAction, type: "stateful" },
  softDeleteBudgetAction: { fn: softDeleteBudgetAction, type: "plain" },
  setBudgetActiveAction: { fn: setBudgetActiveAction, type: "plain" },

  // Goals (4)
  createGoalAction: { fn: createGoalAction, type: "stateful" },
  updateGoalAction: { fn: updateGoalAction, type: "stateful" },
  deleteGoalAction: { fn: deleteGoalAction, type: "plain" },
  setGoalAchievedAction: { fn: setGoalAchievedAction, type: "plain" },

  // Projects (4)
  createProjectAction: { fn: createProjectAction, type: "stateful" },
  updateProjectAction: { fn: updateProjectAction, type: "stateful" },
  deleteProjectAction: { fn: deleteProjectAction, type: "plain" },
  setProjectActiveAction: { fn: setProjectActiveAction, type: "plain" },

  // Wishlist (4)
  createWishlistItemAction: { fn: createWishlistItemAction, type: "stateful" },
  updateWishlistItemAction: { fn: updateWishlistItemAction, type: "stateful" },
  deleteWishlistItemAction: { fn: deleteWishlistItemAction, type: "plain" },
  setWishlistPurchasedAction: { fn: setWishlistPurchasedAction, type: "plain" },

  // Debts (4)
  createDebtAction: { fn: createDebtAction, type: "stateful" },
  updateDebtAction: { fn: updateDebtAction, type: "stateful" },
  setDebtSettledAction: { fn: setDebtSettledAction, type: "plain" },
  deleteDebtAction: { fn: deleteDebtAction, type: "plain" },

  // Loans (4)
  createLoanAction: { fn: createLoanAction, type: "stateful" },
  updateLoanAction: { fn: updateLoanAction, type: "stateful" },
  setLoanActiveAction: { fn: setLoanActiveAction, type: "plain" },
  recordLoanPaymentAction: { fn: recordLoanPaymentAction, type: "stateful" },

  // Subscriptions (5)
  createSubscriptionAction: { fn: createSubscriptionAction, type: "stateful" },
  updateSubscriptionAction: { fn: updateSubscriptionAction, type: "stateful" },
  setSubscriptionActiveAction: {
    fn: setSubscriptionActiveAction,
    type: "plain",
  },
  renewSubscriptionAction: { fn: renewSubscriptionAction, type: "plain" },
  deleteSubscriptionAction: { fn: deleteSubscriptionAction, type: "plain" },

  // Recurring (4)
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
  executeRecurringRuleAction: { fn: executeRecurringRuleAction, type: "plain" },

  // Insights (1)
  updateNotificationSettingsAction: {
    fn: updateNotificationSettingsAction,
    type: "stateful",
  },
};
// Total: 42 actions
```

---

## Step 4 — Push Sync Engine (60 min)

#### [NEW] `src/platform/sync/push-sync.ts`

Drains the mutation queue by replaying actions against the server:

```ts
import { getPendingMutations, markSynced, markFailed } from "./queue-manager";
import { ACTION_REGISTRY } from "./action-registry";
import { emptyActionState } from "@/lib/actions/state";
import { pullSync } from "./pull-sync";

const MAX_ATTEMPTS = 5;

export async function pushSync(): Promise<PushSyncResult> {
  if (!navigator.onLine) return { status: "offline" };

  const pending = await getPendingMutations();
  let synced = 0,
    failed = 0;

  for (const mutation of pending) {
    if (mutation.attempts >= MAX_ATTEMPTS) {
      failed++;
      continue;
    }

    const entry = ACTION_REGISTRY[mutation.action];
    if (!entry) {
      await markFailed(mutation.id, `Unknown action: ${mutation.action}`);
      failed++;
      continue;
    }

    try {
      const formData = new FormData();
      for (const [key, val] of Object.entries(mutation.payload)) {
        formData.append(key, val);
      }

      // Call with correct signature
      if (entry.type === "stateful") {
        const result = await entry.fn(emptyActionState, formData);
        if (!result.ok) throw new Error(result.message);
      } else {
        await entry.fn(formData);
      }

      await markSynced(mutation.id);
      synced++;
    } catch (error) {
      await markFailed(
        mutation.id,
        error instanceof Error ? error.message : "Unknown",
      );
      failed++;
      break; // Stop on first failure — preserve order
    }
  }

  // After push, pull fresh data to get server-generated IDs/timestamps
  if (synced > 0) await pullSync();

  return { status: "done", synced, failed, remaining: pending.length - synced };
}
```

---

## Step 5 — Combined Sync Hook (30 min)

#### [NEW] `src/platform/sync/use-sync.ts`

Replaces the Phase 7 `use-pull-sync.ts` with a combined push+pull hook:

```tsx
"use client";

export function useSync() {
  const queryClient = useQueryClient();
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);

  const sync = useCallback(async () => {
    setSyncing(true);
    // Push first (local → server), then pull (server → local)
    await pushSync();
    await pullSync();
    queryClient.invalidateQueries();
    setPendingCount(await getPendingCount());
    setSyncing(false);
  }, [queryClient]);

  // Auto-sync triggers:
  // 1. App launch
  useEffect(() => { sync(); }, []);
  // 2. Come online
  useEffect(() => { window.addEventListener("online", sync); ... }, [sync]);
  // 3. Window focus (debounced 5s)
  useEffect(() => { document.addEventListener("visibilitychange", ...); }, [sync]);
  // 4. SW background sync message
  useEffect(() => { navigator.serviceWorker?.addEventListener("message", ...); }, [sync]);
  // 5. Periodic (every 5 min)
  useEffect(() => { const id = setInterval(sync, 5 * 60 * 1000); ... }, [sync]);

  return { isOnline, pendingCount, syncing, sync };
}
```

---

## Step 6 — Connectivity Bar (30 min)

#### [NEW] `src/components/layout/connectivity-bar.tsx`

```tsx
"use client";

import { useSync } from "@/platform/sync/use-sync";

export function ConnectivityBar() {
  const { isOnline, pendingCount, syncing } = useSync();

  if (isOnline && pendingCount === 0) return null; // Hidden when all good

  return (
    <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+3.5rem)] left-0 right-0 md:bottom-0 ...">
      {!isOnline
        ? "☁️ Offline · changes will sync when online"
        : syncing
          ? "🔄 Syncing..."
          : `${pendingCount} pending changes`}
    </div>
  );
}
```

> [!NOTE]
> Positioned above the mobile bottom nav (which has `pb-[safe-area]`).
> On desktop it sits at the bottom.

#### [MODIFY] [app-shell.tsx](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/components/layout/app-shell.tsx)

Add `<ConnectivityBar />`.

---

## Step 7 — Offline-Capable Mutation Hooks (2–3 days)

Upgrade each React Query mutation hook to check connectivity and queue
when offline. Pattern:

```tsx
export function useCreateAccount() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (formData: FormData) => {
      // 1. Build optimistic row
      const optimistic = {
        id: crypto.randomUUID(),
        name: formData.get("name") as string,
        ...
      };

      // 2. Write to IndexedDB immediately
      const current = await readAll("accounts");
      await writeAll("accounts", [...current, optimistic]);

      if (navigator.onLine) {
        // 3a. Online → call server action directly
        return createAccountAction(emptyActionState, formData);
      } else {
        // 3b. Offline → queue for later sync
        await enqueueMutation({
          action: "createAccountAction",
          actionType: "stateful",
          payload: Object.fromEntries(formData) as Record<string, string>,
          invalidateKeys: [["accounts"]],
          store: "accounts",
          rollbackData: current,
        });
        return actionSuccess("Saved offline — will sync when online");
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["accounts"] }),
  });
}
```

Create mutation hooks for:

| Feature       | Mutations                             | Files                           |
| ------------- | ------------------------------------- | ------------------------------- |
| accounts      | create, update, delete                | `use-account-mutations.ts`      |
| categories    | create, update, delete                | `use-category-mutations.ts`     |
| transactions  | create, update, delete                | `use-transaction-mutations.ts`  |
| budgets       | create, update, delete, toggle        | `use-budget-mutations.ts`       |
| goals         | create, update, delete, achieve       | `use-goal-mutations.ts`         |
| projects      | create, update, delete, toggle        | `use-project-mutations.ts`      |
| wishlist      | create, update, delete, purchase      | `use-wishlist-mutations.ts`     |
| debts         | create, update, delete, settle        | `use-debt-mutations.ts`         |
| loans         | create, update, toggle, payment       | `use-loan-mutations.ts`         |
| subscriptions | create, update, delete, toggle, renew | `use-subscription-mutations.ts` |
| recurring     | create, update, deactivate, execute   | `use-recurring-mutations.ts`    |
| insights      | update settings                       | `use-insight-mutations.ts`      |

**Total: 12 mutation hook files, covering all 42 actions.**

---

## Step 8 — Update Form Components (2 days)

Modify existing form components to use the new mutation hooks instead of
calling server actions directly via `useServerActionForm`:

**Before:**

```tsx
const { state, formRef, submitFormData, isPending } =
  useServerActionForm(createAccountAction);
```

**After:**

```tsx
const { mutate, isPending, data } = useCreateAccount();
const handleSubmit = (formData: FormData) => mutate(formData);
```

Or keep `useServerActionForm` for online path and add offline fallback.
Decision depends on how much refactoring we want per form.

> [!TIP]
> **Recommended approach:** Keep `useServerActionForm` for the online path
> (it handles `useActionState` correctly). Add an `onSubmit` interceptor
> that checks `navigator.onLine` and queues if offline.

---

## Step 9 — Upgrade Service Worker (20 min)

#### [MODIFY] [sw.js](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/public/sw.js)

Three changes:

**A. Navigation → cache-first** (was network-first):

```js
// For a mobile PWA, always serve the app shell from cache.
// Data comes from IndexedDB, not from server-rendered HTML.
if (request.mode === "navigate") {
  event.respondWith(cacheFirstWithFallback(request));
  return;
}
```

**B. API route caching:**

```js
if (url.pathname.startsWith("/api/")) {
  event.respondWith(staleWhileRevalidate(request));
  return;
}
```

**C. Background Sync:**

```js
self.addEventListener("sync", (event) => {
  if (event.tag === "sync-mutations") {
    event.waitUntil(
      self.clients.matchAll().then((clients) => {
        clients.forEach((client) => {
          client.postMessage({ type: "SYNC_REQUESTED" });
        });
      }),
    );
  }
});
```

**D. Bump cache version:** `"v2"` → `"v3"`

---

## Step 10 — Register Background Sync (10 min)

When a mutation is queued offline, register a background sync:

```ts
// In queue-manager.ts, after enqueueMutation:
if ("serviceWorker" in navigator && "SyncManager" in window) {
  const reg = await navigator.serviceWorker.ready;
  await reg.sync.register("sync-mutations");
}
```

This tells the browser to wake the SW when connectivity returns, even if
the tab is closed.

---

## Conflict Resolution

### Strategy: Last-Write-Wins + Server-Derived Balances

| Scenario                           | Resolution                                         |
| ---------------------------------- | -------------------------------------------------- |
| Same entity edited on 2 devices    | Last sync push wins                                |
| Offline create + online create     | Both survive (different UUIDs)                     |
| Offline delete + already deleted   | Idempotent soft-delete                             |
| Account balance conflict           | Server recalculates via `CreateTransactionUseCase` |
| Goal `current_amount` conflict     | Server recalculates from linked transactions       |
| Queue: create → update same entity | Replayed in order. If create fails, queue stops.   |

> Balances and computed fields are **never synced directly**. Server
> use cases always recalculate from source data during push sync.

---

## Implementation Plan Summary

| Step | Task                             | New files    | Modified files        | Time      |
| ---- | -------------------------------- | ------------ | --------------------- | --------- |
| 0    | Supabase migration (SQL + types) | 0            | 8 type files + SQL    | 60 min    |
| 1    | Mutation queue IndexedDB store   | 0            | 1 (config.ts)         | 30 min    |
| 2    | Queue manager                    | 1            | 0                     | 45 min    |
| 3    | Action registry (42 actions)     | 1            | 0                     | 30 min    |
| 4    | Push sync engine                 | 1            | 0                     | 60 min    |
| 5    | Combined sync hook               | 1            | 1 (replace pull-only) | 30 min    |
| 6    | Connectivity bar                 | 1            | 1 (app-shell)         | 30 min    |
| 7    | Mutation hooks (12 features)     | 12           | 0                     | 3–4 hours |
| 8    | Update form components           | 0            | ~13 forms             | 2 days    |
| 9    | Upgrade service worker           | 0            | 1 (sw.js)             | 20 min    |
| 10   | Register background sync         | 0            | 1 (queue-manager)     | 10 min    |
| 11   | Unit tests (sync + queue)        | 3 test files | 0                     | 2 hours   |
| 12   | Manual offline testing           | 0            | 0                     | 2 hours   |
| 13   | Verify                           | 0            | 0                     | 30 min    |

### Dependency Graph

```
Step 0 (Supabase migration — do first, independently)
  │
Step 1 (queue store)
  └── Step 2 (queue manager)
        └── Step 3 (action registry)
              └── Step 4 (push sync)
                    └── Step 5 (combined sync hook)
                          └── Step 6 (connectivity bar)
                          └── Step 7 (mutation hooks)
                                └── Step 8 (update forms)
Step 9 (SW upgrade — independent)
Step 10 (background sync registration — after Step 2 + 9)
Step 11–13 (after all above)
```

---

## Verification

```bash
pnpm typecheck
pnpm lint
pnpm test:run
node --check public/sw.js
pnpm build
```

### Manual Test Scenarios

| #   | Scenario                                                                    | Expected                                                         |
| --- | --------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| 1   | Go offline → create transaction                                             | Saved to IndexedDB, queued. UI shows it immediately.             |
| 2   | Check IndexedDB `_mutation_queue`                                           | 1 pending mutation visible                                       |
| 3   | Come online                                                                 | Connectivity bar: "Syncing..." → mutation replayed → queue empty |
| 4   | Create 3 transactions offline → come online                                 | All 3 sync in creation order, balances correct                   |
| 5   | Create transaction offline → close tab → reopen online                      | Queue persists, syncs on app launch                              |
| 6   | Create with invalid data offline → come online                              | Sync fails, mutation marked "failed" with error                  |
| 7   | Delete account offline → come online                                        | Soft delete replayed, account removed on server                  |
| 8   | Edit same account on 2 devices (one offline)                                | Last sync push wins                                              |
| 9   | Offline → create account → create transaction on that account → come online | Both sync in order, balance correct                              |

---

## Final State After All Three Phases

```
Phase 6: Instant visual feedback (skeletons + parallel queries)
    ↓
Phase 7: Instant data display (IndexedDB + React Query + pull sync)
    ↓
Phase 8: Full offline capability (mutation queue + push sync + auto sync)
    =
🎯 True mobile-first offline PWA with Supabase auto-sync
```

| Capability                   | Status           |
| ---------------------------- | ---------------- |
| Instant navigation (< 50ms)  | ✅               |
| Offline reads                | ✅               |
| Offline writes               | ✅               |
| Auto sync on reconnect       | ✅               |
| Background sync (tab closed) | ✅               |
| Connectivity awareness UI    | ✅               |
| PWA installable              | ✅ (was already) |
| Works on slow 3G             | ✅               |
| No data loss                 | ✅               |
