# Phase 7 — Local-First Reads

> **Goal:** All data reads come from IndexedDB. Pages load in < 50ms on
> repeat visits. Offline reads work for all previously-synced data.
>
> **Effort:** 1–2 weeks · **Risk:** Medium · **Depends on:** Phase 6
>
> **Ref:** [Architecture](file:///C:/Users/meets/.gemini/antigravity/brain/273120fe-1a1a-4e3b-aef7-117e6863d326/architecture.md)

---

## What This Phase Delivers

| Before (Phase 6)                           | After (Phase 7)                           |
| ------------------------------------------ | ----------------------------------------- |
| Skeleton → 500ms wait → content            | Content appears instantly from cache      |
| Every navigation hits Supabase             | Navigation reads from IndexedDB           |
| Offline = blank page                       | Offline = full read access to cached data |
| No client data layer                       | React Query + IndexedDB                   |
| Dead Zustand store + placeholder IndexedDB | Real domain stores, live data             |

---

## The Shift: Server Shell + Client Data

**Before** — server component fetches data and renders:

```
page.tsx (async) → getSupabaseAndUser → getAccounts → render HTML → send to browser
```

**After** — server component is a static shell, client component reads local data:

```
page.tsx (sync) → renders <AppShell> + <AccountsView />
AccountsView ("use client") → useAccounts() → IndexedDB read (instant) → render
                                  └── background: fetch /api/accounts → update IndexedDB
```

---

## Implementation Plan

### Step 1 — Dependencies (5 min)

```bash
pnpm add @tanstack/react-query
pnpm remove zustand
```

Delete dead code:

- `src/stores/counter-store.ts`
- `src/stores/index.ts`
- Remove `src/stores/` directory

---

### Step 2 — Query Provider (10 min)

#### [NEW] `src/providers/query-provider.tsx`

```tsx
"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000, // 30s before background refetch
            gcTime: 1000 * 60 * 60, // 1h in-memory cache
            refetchOnWindowFocus: true,
            retry: 1,
          },
        },
      }),
  );

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
```

#### [MODIFY] [layout.tsx](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/app/layout.tsx)

Wrap children: `<QueryProvider>{children}</QueryProvider>`

---

### Step 3 — IndexedDB Domain Schema (45 min)

#### [MODIFY] [config.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/platform/indexed-db/config.ts)

Replace placeholder. Row types import from existing `features/*/domain/types.ts`:

```ts
import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";
import type { Transaction } from "@/features/transactions/domain/types";
// ... all 14 domain types + NotificationSettings

export const DB_NAME = "expense-manager"; // was "offline-pwa-starter"
export const DB_VERSION = 2; // was 1

export interface AppDatabaseSchema extends DBSchema {
  accounts: {
    key: string;
    value: Account;
    indexes: { "by-updated-at": string };
  };
  categories: { key: string; value: Category; indexes: { "by-type": string } };
  transactions: {
    key: string;
    value: Transaction;
    indexes: { "by-date": string; "by-account": string };
  };
  budgets: { key: string; value: Budget; indexes: { "by-updated-at": string } };
  goals: { key: string; value: Goal; indexes: {} };
  projects: { key: string; value: Project; indexes: {} };
  wishlist: {
    key: string;
    value: WishlistItem;
    indexes: { "by-goal": string };
  }; // matches Supabase table name
  loans: { key: string; value: Loan; indexes: {} };
  loan_payments: {
    key: string;
    value: LoanPayment;
    indexes: { "by-loan": string };
  };
  debts: { key: string; value: Debt; indexes: {} };
  subscriptions: { key: string; value: Subscription; indexes: {} };
  recurring_rules: { key: string; value: RecurringRule; indexes: {} };
  notification_settings: {
    key: string;
    value: NotificationSettings;
    indexes: {};
  }; // single row per user
  profiles: { key: string; value: ProfileRow; indexes: {} }; // single row (daily_limit)
  _sync_meta: { key: string; value: SyncMeta; indexes: {} };
}

export type SyncMeta = {
  store: string;
  lastSyncedAt: string | null;
  status: "idle" | "syncing" | "error";
  error: string | null;
};
```

#### [MODIFY] [crud.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/platform/indexed-db/crud.ts)

Replace placeholder CRUD with generic typed helpers:

```ts
export async function readAll<T extends StoreName>(
  store: T,
): Promise<StoreValue<T>[]>;
export async function readOne<T extends StoreName>(
  store: T,
  id: string,
): Promise<StoreValue<T> | undefined>;
export async function writeAll<T extends StoreName>(
  store: T,
  rows: StoreValue<T>[],
): Promise<void>;
export async function upsertMany<T extends StoreName>(
  store: T,
  rows: StoreValue<T>[],
): Promise<void>;
export async function deleteOne<T extends StoreName>(
  store: T,
  id: string,
): Promise<void>;
```

---

### Step 4 — API Routes (60 min)

Client components can't call Supabase server helpers (cookies aren't accessible).
Create thin API route handlers — one per feature.

Each follows the same pattern:

```ts
// src/app/api/accounts/route.ts
import { NextResponse } from "next/server";
import { getSupabaseAndUser } from "@/features/auth/server/session";
import { getAccounts } from "@/features/accounts/server/queries";

export async function GET() {
  try {
    const { supabase } = await getSupabaseAndUser();
    const data = await getAccounts(supabase);
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
```

| #   | Route                          | Feature query                                   | File                                       |
| --- | ------------------------------ | ----------------------------------------------- | ------------------------------------------ |
| 1   | `GET /api/accounts`            | `getAccounts`                                   | `src/app/api/accounts/route.ts`            |
| 2   | `GET /api/categories`          | `getCategories`                                 | `src/app/api/categories/route.ts`          |
| 3   | `GET /api/transactions`        | `getTransactions` (filter params)               | `src/app/api/transactions/route.ts`        |
| 4   | `GET /api/transactions/[id]`   | `getTransactionById`                            | `src/app/api/transactions/[id]/route.ts`   |
| 5   | `GET /api/budgets`             | `getBudgets`                                    | `src/app/api/budgets/route.ts`             |
| 6   | `GET /api/budgets/[id]`        | `getBudgetById`                                 | `src/app/api/budgets/[id]/route.ts`        |
| 7   | `GET /api/goals`               | `getGoals`                                      | `src/app/api/goals/route.ts`               |
| 8   | `GET /api/goals/[id]`          | `getGoalById`                                   | `src/app/api/goals/[id]/route.ts`          |
| 9   | `GET /api/projects`            | `getProjects`                                   | `src/app/api/projects/route.ts`            |
| 10  | `GET /api/projects/[id]`       | `getProjectById`                                | `src/app/api/projects/[id]/route.ts`       |
| 11  | `GET /api/wishlist`            | `getWishlistItems`                              | `src/app/api/wishlist/route.ts`            |
| 12  | `GET /api/loans`               | `getLoans` (reads `loan_analytics` view)        | `src/app/api/loans/route.ts`               |
| 13  | `GET /api/loans/raw`           | `getLoanRows` (raw `loans` table for edit form) | `src/app/api/loans/raw/route.ts`           |
| 14  | `GET /api/loans/[id]`          | `getLoanById`                                   | `src/app/api/loans/[id]/route.ts`          |
| 15  | `GET /api/loans/[id]/payments` | `getLoanPayments`                               | `src/app/api/loans/[id]/payments/route.ts` |
| 16  | `GET /api/debts`               | `getDebts`                                      | `src/app/api/debts/route.ts`               |
| 17  | `GET /api/subscriptions`       | `getSubscriptions`                              | `src/app/api/subscriptions/route.ts`       |
| 18  | `GET /api/recurring`           | `getRecurringRules`                             | `src/app/api/recurring/route.ts`           |
| 19  | `GET /api/insights`            | `getInsightsOverview`                           | `src/app/api/insights/route.ts`            |
| 20  | `GET /api/insights/settings`   | `getNotificationSettings`                       | `src/app/api/insights/settings/route.ts`   |
| 21  | `GET /api/profiles`            | `getDailyLimit` (read-only)                     | `src/app/api/profiles/route.ts`            |

> [!NOTE]
> **No `/api/dashboard` route needed.** `getDashboardSummary` is a pure
> function — compute it client-side from `useAccounts()` + `useTransactions()`
> data via `useMemo()`.

---

### Step 5 — React Query Hooks (60 min)

Create a `hooks/` directory in each feature (only `transactions` has one currently).

#### Pattern: `src/features/{name}/hooks/use-{name}.ts`

```tsx
"use client";

import { useQuery } from "@tanstack/react-query";
import { readAll, writeAll } from "@/platform/indexed-db/crud";

export function useAccounts() {
  return useQuery({
    queryKey: ["accounts"],
    queryFn: async () => {
      // 1. Fetch fresh from API
      const res = await fetch("/api/accounts");
      if (!res.ok) throw new Error("Failed to fetch");
      const accounts = await res.json();

      // 2. Write to IndexedDB for next time
      await writeAll("accounts", accounts);
      return accounts;
    },
    // 3. Use IndexedDB data as instant placeholder
    placeholderData: async () => {
      try {
        const cached = await readAll("accounts");
        return cached.length > 0 ? cached : undefined;
      } catch {
        return undefined;
      }
    },
    staleTime: 30_000,
  });
}
```

| Feature       | Hook                   | Query key                   | Notes                                                         |
| ------------- | ---------------------- | --------------------------- | ------------------------------------------------------------- |
| accounts      | `use-accounts.ts`      | `["accounts"]`              |                                                               |
| categories    | `use-categories.ts`    | `["categories"]`            |                                                               |
| transactions  | `use-transactions.ts`  | `["transactions", filters]` | Passes filter searchParams                                    |
| budgets       | `use-budgets.ts`       | `["budgets"]`               | Returns `BudgetWithUsage[]`                                   |
| goals         | `use-goals.ts`         | `["goals"]`                 |                                                               |
| projects      | `use-projects.ts`      | `["projects"]`              | Returns `ProjectWithSummary[]`                                |
| wishlist      | `use-wishlist.ts`      | `["wishlist"]`              |                                                               |
| loans         | `use-loans.ts`         | `["loans"]`                 | Returns `LoanAnalytics[]`                                     |
| debts         | `use-debts.ts`         | `["debts"]`                 |                                                               |
| subscriptions | `use-subscriptions.ts` | `["subscriptions"]`         |                                                               |
| recurring     | `use-recurring.ts`     | `["recurring"]`             |                                                               |
| insights      | `use-insights.ts`      | `["insights"]`              | 1 sequential + 9 parallel sub-queries                         |
| dashboard     | `use-dashboard.ts`     | `["dashboard"]`             | Pure computation from accounts + transactions via `useMemo()` |

---

### Step 6 — Action Invalidation Helper (10 min)

#### [NEW] `src/lib/actions/use-action-invalidation.ts`

When a server action succeeds (via `useServerActionForm`), invalidate the
React Query cache so the UI refetches fresh data:

```tsx
"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { ActionState } from "./state";

export function useActionInvalidation(state: ActionState, keys: string[][]) {
  const queryClient = useQueryClient();
  const prevOk = useRef(state.ok);

  useEffect(() => {
    if (state.ok && !prevOk.current) {
      keys.forEach((k) => queryClient.invalidateQueries({ queryKey: k }));
    }
    prevOk.current = state.ok;
  }, [state.ok, queryClient, keys]);
}
```

---

### Step 7 — Pull Sync Engine (45 min)

#### [NEW] `src/platform/sync/pull-sync.ts`

Background data sync from Supabase → IndexedDB:

```ts
import { readAll, upsertMany, deleteOne } from "../indexed-db/crud";

const SYNC_ORDER = [
  "accounts",
  "categories",
  "transactions",
  "budgets",
  "goals",
  "projects",
  "wishlist",
  "loans",
  "loan_payments",
  "debts",
  "subscriptions",
  "recurring_rules",
  "notification_settings",
  "profiles",
] as const;

export async function pullSync(): Promise<PullSyncResult> {
  if (!navigator.onLine) return { status: "offline" };

  let synced = 0;
  let errors = 0;

  for (const store of SYNC_ORDER) {
    try {
      const meta = await getSyncMeta(store);
      const url = meta.lastSyncedAt
        ? `/api/${store}?since=${meta.lastSyncedAt}`
        : `/api/${store}`;

      const res = await fetch(url);
      if (!res.ok) {
        errors++;
        continue;
      }

      const rows = await res.json();

      // Separate deletes from upserts
      const deleted = rows.filter((r: any) => r.deleted_at);
      const active = rows.filter((r: any) => !r.deleted_at);

      for (const row of deleted) {
        await deleteOne(store, row.id);
      }
      if (active.length > 0) {
        await upsertMany(store, active);
      }

      await setSyncMeta(store, {
        lastSyncedAt: new Date().toISOString(),
        status: "idle",
      });
      synced++;
    } catch {
      errors++;
    }
  }

  return { status: "done", synced, errors };
}
```

#### [NEW] `src/platform/sync/use-pull-sync.ts`

Hook that triggers pull sync on mount, online event, and window focus:

```tsx
"use client";

export function usePullSync() {
  const queryClient = useQueryClient();

  const sync = useCallback(async () => {
    const result = await pullSync();
    if (result.status === "done" && result.synced > 0) {
      queryClient.invalidateQueries(); // Refresh all queries from new local data
    }
  }, [queryClient]);

  // Sync on mount (app launch)
  useEffect(() => {
    sync();
  }, []);

  // Sync when coming online
  useEffect(() => {
    window.addEventListener("online", sync);
    return () => window.removeEventListener("online", sync);
  }, [sync]);

  // Sync on window focus (debounced)
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const handler = () => {
      if (document.visibilityState === "visible") {
        clearTimeout(timeout);
        timeout = setTimeout(sync, 5000);
      }
    };
    document.addEventListener("visibilitychange", handler);
    return () => {
      document.removeEventListener("visibilitychange", handler);
      clearTimeout(timeout);
    };
  }, [sync]);
}
```

Mount `usePullSync()` in the root layout or `AppShell`.

---

### Step 8 — Migrate Pages: Pilot (accounts + categories) (45 min)

**Before:**

```tsx
// src/app/accounts/page.tsx
export default async function AccountsPage({ searchParams }) {
  const { supabase } = await getSupabaseAndUser();
  const accounts = await getAccounts(supabase);
  return <AppShell>{/* inline render */}</AppShell>;
}
```

**After:**

```tsx
// src/app/accounts/page.tsx
import { AccountsView } from "@/features/accounts/components/accounts-view";

export default function AccountsPage() {
  return (
    <AppShell>
      <AccountsView />
    </AppShell>
  );
}
```

```tsx
// src/features/accounts/components/accounts-view.tsx
"use client";

import { useAccounts } from "../hooks/use-accounts";
import { PageSkeleton } from "@/components/ui/page-skeleton";

export function AccountsView() {
  const { data: accounts, isLoading, isPlaceholderData } = useAccounts();

  if (isLoading && !accounts) return <PageSkeleton variant="list" />;

  return (
    <>
      {isPlaceholderData && <SyncIndicator />}
      {/* ... existing JSX from old page.tsx, now client-rendered */}
    </>
  );
}
```

**Key rules:**

- `page.tsx` stays a server component — keeps `export const metadata`
- `page.tsx` becomes sync (no `async`, no data fetching)
- New `*-view.tsx` component is `"use client"` with the React Query hook
- `loading.tsx` from Phase 6 still works as outer Suspense fallback
- Form components keep using `useServerActionForm` (unchanged)

---

### Step 9 — Migrate remaining pages (3–5 days)

| Batch | Features                                                      | New view components                                        | Pages modified |
| ----- | ------------------------------------------------------------- | ---------------------------------------------------------- | -------------- |
| A     | transactions (list + filters + edit)                          | `TransactionsView`, `TransactionEditView`                  | 2              |
| B     | budgets (list + detail)                                       | `BudgetsView`, `BudgetDetailView`                          | 2              |
| C     | dashboard                                                     | `DashboardView`                                            | 1              |
| D     | planning (goals, projects, wishlist + detail)                 | `PlanningView`, `GoalDetailView`, `ProjectDetailView`      | 3              |
| E     | advanced-finance (loans, debts, subs + loan detail + payment) | `AdvancedFinanceView`, `LoanDetailView`, `LoanPaymentView` | 3              |
| F     | recurring                                                     | `RecurringView`                                            | 1              |
| G     | insights                                                      | `InsightsView`                                             | 1              |
| H     | settings                                                      | `SettingsView`                                             | 1              |

---

### Step 10 — Wire `useActionInvalidation` to forms (40 min)

For every form component that uses `useServerActionForm`, add invalidation:

```tsx
// In each form component:
const { state, formRef, submitFormData, isPending } =
  useServerActionForm(createAccountAction);
useActionInvalidation(state, [["accounts"]]);
```

**13 form components** need this (not `auth-form` — it has its own pattern):
`account-form`, `budget-form`, `category-form`, `debt-form`,
`goal-form`, `loan-form`, `loan-payment-form`, `notification-settings-form`,
`project-form`, `recurring-rule-form`, `subscription-form`,
`transaction-form`, `wishlist-form`

---

### Step 11 — Update barrel exports (15 min)

Add new hooks and view components to each feature's `index.ts`.

---

### Step 12 — Verify (30 min)

```bash
pnpm typecheck
pnpm lint
pnpm test:run
pnpm build
```

### Manual Verification Matrix

| Test                                                   | Expected                                       |
| ------------------------------------------------------ | ---------------------------------------------- |
| Navigate to `/accounts` first time                     | Skeleton → data loads → stored in IndexedDB    |
| Navigate away, then back to `/accounts`                | Data appears instantly (< 50ms) from cache     |
| DevTools → Application → IndexedDB → `expense-manager` | All 14 domain stores populated                 |
| Network → Slow 3G → navigate                           | Instant from cache, background refetch visible |
| Network → Offline → navigate                           | Previously visited pages render full data      |
| Create account via form → accounts list                | New account appears after form success         |
| Open in new tab                                        | Full pull sync on mount, all data available    |

---

## Task Dependency Graph

```
Step 1 (deps)
  └── Step 2 (provider)
        └── Step 3 (IndexedDB schema)
              └── Step 4 (API routes)
              └── Step 5 (hooks)
                    └── Step 6 (invalidation helper)
                    └── Step 7 (pull sync engine)
                          └── Step 8 (pilot migration)
                                └── Step 9 (remaining migrations)
                                      └── Step 10 (form invalidation)
                                            └── Step 11 (barrels)
                                                  └── Step 12 (verify)
```

---

## Files Summary

| Type           | Count                                                                                                               |
| -------------- | ------------------------------------------------------------------------------------------------------------------- |
| New files      | ~55 (1 provider + 13 hooks + 21 API routes + ~14 view components + 1 invalidation helper + 2 sync files + 1 barrel) |
| Modified files | ~19 (16 page.tsx + layout.tsx + config.ts + crud.ts)                                                                |
| Deleted files  | 2 (counter-store.ts + stores/index.ts)                                                                              |
| New dep        | `@tanstack/react-query`                                                                                             |
| Removed dep    | `zustand`                                                                                                           |
