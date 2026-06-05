# Phase 6 — Instant UI (Quick Win)

> **Goal:** Eliminate the frozen-page experience. Every navigation shows
> immediate visual feedback while data loads.
>
> **Effort:** 1–2 days · **Risk:** Low · **Dependencies:** None
>
> **Ref:** [Architecture](file:///C:/Users/meets/.gemini/antigravity/brain/273120fe-1a1a-4e3b-aef7-117e6863d326/architecture.md)

---

## What This Phase Delivers

| Before                                       | After                             |
| -------------------------------------------- | --------------------------------- |
| 2–5 second freeze, no visual feedback        | Skeleton appears in < 50ms        |
| Sequential query waterfalls on 4 pages       | All queries run in parallel       |
| Auth checked twice per request               | Deduplicated with `React.cache()` |
| Shared queries re-fetched within same render | Deduplicated with `React.cache()` |

> [!NOTE]
> This phase does **not** change the data architecture. Pages still use SSR
> with Supabase queries. The goal is purely to fix the perceived performance
> — give the user something to look at while the server works.

---

## Route Inventory (Cross-Verified)

**17 pages** exist. **0 `loading.tsx` files** exist. **16 need skeletons.**

| #   | Route                                  | Queries                               | Current pattern    | Needs fix?                         |
| --- | -------------------------------------- | ------------------------------------- | ------------------ | ---------------------------------- |
| 1   | `/`                                    | 3 data + 1 compute + auth             | Sequential ❌      | ✅ Parallelize + skeleton          |
| 2   | `/transactions`                        | 5 data + auth                         | Sequential ❌      | ✅ Parallelize + skeleton          |
| 3   | `/transactions/[id]/edit`              | 5 data + auth                         | `Promise.all` ✅   | Skeleton only                      |
| 4   | `/accounts`                            | 1 data + auth                         | N/A (single query) | Skeleton only                      |
| 5   | `/categories`                          | 1 data + auth                         | N/A                | Skeleton only                      |
| 6   | `/budgets`                             | 2 data + auth                         | Sequential ❌      | ✅ Parallelize + skeleton          |
| 7   | `/budgets/[id]`                        | 1 data + auth                         | N/A                | Skeleton only                      |
| 8   | `/settings`                            | 1 auth call                           | N/A                | Skeleton only                      |
| 9   | `/insights`                            | 1 sequential + 9 parallel sub-queries | N/A                | Skeleton only                      |
| 10  | `/planning`                            | 3 data + auth                         | `Promise.all` ✅   | Skeleton only                      |
| 11  | `/planning/goals/[id]`                 | 1 call (3 internal)                   | N/A                | Skeleton only                      |
| 12  | `/planning/projects/[id]`              | 1 call (2 internal)                   | N/A                | Skeleton only                      |
| 13  | `/recurring`                           | 3 data + auth                         | Sequential ❌      | ✅ Parallelize + skeleton          |
| 14  | `/advanced-finance`                    | 6 data + auth                         | `Promise.all` ✅   | Skeleton only                      |
| 15  | `/advanced-finance/loans/[id]`         | 1 data + auth                         | N/A                | Skeleton only                      |
| 16  | `/advanced-finance/loans/[id]/payment` | Sequential then `Promise.all`         | Partial ✅         | Skeleton only                      |
| 17  | `/auth/login`                          | 1 quick auth check                    | N/A                | ❌ Skip (no AppShell, lightweight) |

---

## Implementation Plan

### Step 1 — Skeleton primitives (10 min)

#### [NEW] `src/components/ui/skeleton.tsx`

Pulsing placeholder block. Matches shadcn/ui API:

```tsx
import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("bg-muted animate-pulse rounded-md", className)}
      {...props}
    />
  );
}
export { Skeleton };
```

#### [NEW] `src/components/ui/page-skeleton.tsx`

6 variants matching common page layouts:

| Variant       | Mimics                      | Used by                                                   |
| ------------- | --------------------------- | --------------------------------------------------------- |
| `"dashboard"` | Summary cards + recent list | `/`                                                       |
| `"list"`      | Filter bar + list rows      | `/transactions`, `/accounts`, `/categories`, `/recurring` |
| `"detail"`    | Back button + card content  | All `[id]` routes                                         |
| `"settings"`  | Single centered card        | `/settings`                                               |
| `"tabbed"`    | Tabs + content area         | `/planning`, `/advanced-finance`                          |
| `"cards"`     | Grid of metric cards        | `/budgets`, `/insights`                                   |

---

### Step 2 — Create 16 `loading.tsx` files (30 min)

Each file follows the same pattern:

```tsx
import { AppShell } from "@/components/layout";
import { PageSkeleton } from "@/components/ui/page-skeleton";

export default function Loading() {
  return (
    <AppShell>
      <PageSkeleton variant="list" />
    </AppShell>
  );
}
```

| #   | File                                                      | Variant       |
| --- | --------------------------------------------------------- | ------------- |
| 1   | `src/app/loading.tsx`                                     | `"dashboard"` |
| 2   | `src/app/transactions/loading.tsx`                        | `"list"`      |
| 3   | `src/app/transactions/[id]/edit/loading.tsx`              | `"detail"`    |
| 4   | `src/app/accounts/loading.tsx`                            | `"list"`      |
| 5   | `src/app/categories/loading.tsx`                          | `"list"`      |
| 6   | `src/app/budgets/loading.tsx`                             | `"cards"`     |
| 7   | `src/app/budgets/[id]/loading.tsx`                        | `"detail"`    |
| 8   | `src/app/settings/loading.tsx`                            | `"settings"`  |
| 9   | `src/app/insights/loading.tsx`                            | `"cards"`     |
| 10  | `src/app/planning/loading.tsx`                            | `"tabbed"`    |
| 11  | `src/app/planning/goals/[id]/loading.tsx`                 | `"detail"`    |
| 12  | `src/app/planning/projects/[id]/loading.tsx`              | `"detail"`    |
| 13  | `src/app/recurring/loading.tsx`                           | `"list"`      |
| 14  | `src/app/advanced-finance/loading.tsx`                    | `"tabbed"`    |
| 15  | `src/app/advanced-finance/loans/[id]/loading.tsx`         | `"detail"`    |
| 16  | `src/app/advanced-finance/loans/[id]/payment/loading.tsx` | `"detail"`    |

---

### Step 3 — Parallelize 4 sequential pages (15 min)

#### [MODIFY] [page.tsx](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/app/page.tsx) — Dashboard

```diff
-const accounts = await getAccounts(supabase);
-const categories = await getCategories(supabase);
-const transactions = await getTransactions(supabase);
+const [accounts, categories, transactions] = await Promise.all([
+  getAccounts(supabase),
+  getCategories(supabase),
+  getTransactions(supabase),
+]);
```

#### [MODIFY] [page.tsx](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/app/transactions/page.tsx) — Transactions

```diff
-const accounts = await getAccounts(supabase);
-const categories = await getCategories(supabase);
-const goals = await getGoals(supabase);
-const projects = await getProjects(supabase);
-const transactions = await getTransactions(supabase, { ... });
+const [accounts, categories, goals, projects, transactions] =
+  await Promise.all([
+    getAccounts(supabase),
+    getCategories(supabase),
+    getGoals(supabase),
+    getProjects(supabase),
+    getTransactions(supabase, { ... }),
+  ]);
```

#### [MODIFY] [page.tsx](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/app/budgets/page.tsx) — Budgets

```diff
-const categories = await getCategories(supabase);
-const budgets = await getBudgets(supabase);
+const [categories, budgets] = await Promise.all([
+  getCategories(supabase),
+  getBudgets(supabase),
+]);
```

#### [MODIFY] [page.tsx](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/app/recurring/page.tsx) — Recurring

```diff
-const accounts = await getAccounts(supabase);
-const categories = await getCategories(supabase);
-const rules = await getRecurringRules(supabase);
+const [accounts, categories, rules] = await Promise.all([
+  getAccounts(supabase),
+  getCategories(supabase),
+  getRecurringRules(supabase),
+]);
```

---

### Step 4 — Deduplicate auth with `React.cache()` (5 min)

#### [MODIFY] [session.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/features/auth/server/session.ts)

```diff
+import { cache } from "react";

-export async function getSupabaseAndUser() {
+export const getSupabaseAndUser = cache(async () => {
   // ... existing code ...
-}
+});

-export async function getUser() {
+export const getUser = cache(async () => {
   // ... existing code ...
-}
+});
```

---

### Step 5 — Deduplicate shared queries with `React.cache()` (10 min)

Apply to the 3 most reused query functions:

#### [MODIFY] [queries.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/features/accounts/server/queries.ts)

#### [MODIFY] [queries.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/features/categories/server/queries.ts)

#### [MODIFY] [queries.ts](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/src/features/transactions/server/queries.ts)

Wrap each with `cache()` from React.

---

### Step 6 — Verify (15 min)

```bash
pnpm typecheck     # No type errors
pnpm lint          # Clean
pnpm test:run      # Existing tests pass
pnpm build         # Production build OK
```

Manual: `pnpm dev` → navigate between pages → confirm skeletons appear instantly.

---

## Task Dependency Graph

```
Step 1 (skeleton primitives)
  └── Step 2 (loading.tsx files)
Step 3 (parallelize queries)     ← independent
Step 4 (auth cache)              ← independent
Step 5 (query cache)             ← independent
  └── Step 6 (verify)            ← after all above
```

## Files Summary

| Type      | Count                                                      |
| --------- | ---------------------------------------------------------- |
| New       | 18 (1 skeleton.tsx + 1 page-skeleton.tsx + 16 loading.tsx) |
| Modified  | 8 (4 pages + 1 session.ts + 3 queries.ts)                  |
| **Total** | **26 files**                                               |
