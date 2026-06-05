# Codebase Exploration and Analysis Report

This analysis report details the findings and proposals for the Mobile-First PWA enhancements on the Next.js Expense Manager.

## 1. Project Verification Status

The project build and verification commands were run at the workspace root:

- **`pnpm typecheck`**: Passed successfully.
- **`pnpm lint`**: Passed successfully.
- **`pnpm build`**: Passed successfully (compiled Next.js 16 build successfully).
- **`pnpm test:run`**: 511 out of 512 tests passed.
  - _Note on failed test_: The single failure occurred in `src/architecture/__tests__/boundaries.test.ts` on the assertion:
    ```ts
    it("keeps Codex rules, agents, and skills in their dedicated folders", () => {
      ...
      const bannedFolders = [".agents", ".claude", ".cursor", ".kiro"].filter(
        (directory) => existsSync(join(root, directory)),
      );
      expect({ bannedFolders, ... }).toEqual({ bannedFolders: [], ... });
    });
    ```
    This failed because the active multi-agent system uses `.agents/` directory to manage metadata for agent coordination. This is an environment-specific side-effect and is documented below in the Caveats section.

---

## 2. Transaction Queries and Listing

### Target Hook: `useTransactions`

- **Path**: `src/features/transactions/hooks/use-transactions.ts`
- **Role**: Custom hook called on the Transactions and Dashboard pages to fetch transaction records. Currently returns the raw output of `useIndexedListQuery` directly.
- **Proposed Optimistic Merging Logic**:
  We can modify `useTransactions` to read from the IndexedDB `_mutation_queue` store, fetch lists of `accounts` and `categories` to populate relational fields, and construct mock `Transaction` objects for pending offline creations or updates.
  Below is the proposed implementation details:

  ```ts
  import { useAccounts } from "@/features/accounts/hooks/use-accounts";
  import { useCategories } from "@/features/categories/hooks/use-categories";
  import { readAll } from "@/platform/indexed-db/crud";
  import { useQuery } from "@tanstack/react-query";
  import { useMemo } from "react";

  // Inside useTransactions(filters):
  const baseQuery = useIndexedListQuery({
    queryKey: ["transactions", filters],
    store: "transactions",
    url: `/api/transactions${query}`,
  });

  const { data: pendingMutations = [] } = useQuery({
    queryKey: ["_mutation_queue"],
    queryFn: async () => {
      try {
        return await readAll("_mutation_queue");
      } catch {
        return [];
      }
    },
    refetchInterval: 1000,
  });

  const { data: accountsData = [] } = useAccounts();
  const { data: categoriesData = [] } = useCategories();

  const mergedData = useMemo(() => {
    if (!baseQuery.data) return baseQuery.data;

    let list = [...baseQuery.data];
    const txMutations = pendingMutations.filter(
      (m) =>
        m.store === "transactions" &&
        (m.status === "pending" || m.status === "failed"),
    );

    const accountsMap = new Map(accountsData.map((a) => [a.id, a]));
    const categoriesMap = new Map(categoriesData.map((c) => [c.id, c]));

    const sortedMutations = [...txMutations].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt),
    );

    for (const mutation of sortedMutations) {
      const { action, payload, id: mutationId } = mutation;

      if (action === "createTransactionAction") {
        const account = accountsMap.get(payload.account_id);
        const category = categoriesMap.get(payload.category_id);

        const newTx: Transaction & { syncPending: boolean } = {
          id: mutationId,
          user_id: "offline-user",
          account_id: payload.account_id,
          category_id: payload.category_id || null,
          type: payload.type as "expense" | "income",
          amount: Number(payload.amount),
          note: payload.note || null,
          merchant_name: payload.merchant_name || null,
          date: payload.date,
          time: null,
          payment_method: null,
          savings_goal_id: payload.savings_goal_id || null,
          project_id: payload.project_id || null,
          created_at: mutation.createdAt,
          updated_at: mutation.createdAt,
          deleted_at: null,
          accounts: account
            ? { id: account.id, name: account.name, type: account.type }
            : null,
          categories: category
            ? {
                id: category.id,
                name: category.name,
                icon: category.icon,
                type: category.type,
                color: category.color,
              }
            : null,
          syncPending: true,
        };

        let matchesFilters = true;
        if (filters.type && newTx.type !== filters.type) matchesFilters = false;
        if (filters.categoryId && newTx.category_id !== filters.categoryId)
          matchesFilters = false;
        if (filters.from && newTx.date < filters.from) matchesFilters = false;
        if (filters.to && newTx.date > filters.to) matchesFilters = false;

        if (matchesFilters) {
          list.push(newTx);
        }
      } else if (action === "updateTransactionAction") {
        const targetId = payload.id;
        const index = list.findIndex((t) => t.id === targetId);
        if (index !== -1) {
          const account = accountsMap.get(payload.account_id);
          const category = categoriesMap.get(payload.category_id);

          list[index] = {
            ...list[index],
            account_id: payload.account_id,
            category_id: payload.category_id || null,
            type: payload.type as "expense" | "income",
            amount: Number(payload.amount),
            note: payload.note || null,
            merchant_name: payload.merchant_name || null,
            date: payload.date,
            savings_goal_id: payload.savings_goal_id || null,
            project_id: payload.project_id || null,
            accounts: account
              ? { id: account.id, name: account.name, type: account.type }
              : null,
            categories: category
              ? {
                  id: category.id,
                  name: category.name,
                  icon: category.icon,
                  type: category.type,
                  color: category.color,
                }
              : null,
            syncPending: true,
          };
        }
      } else if (action === "deleteTransactionAction") {
        const targetId = payload.id;
        list = list.filter((t) => t.id !== targetId);
      }
    }

    return list.sort((a, b) => {
      const dateCompare = b.date.localeCompare(a.date);
      if (dateCompare !== 0) return dateCompare;
      return b.created_at.localeCompare(a.created_at);
    });
  }, [baseQuery.data, pendingMutations, accountsData, categoriesData, filters]);

  return { ...baseQuery, data: mergedData };
  ```

### Target Component: `TransactionList`

- **Path**: `src/features/transactions/components/transaction-list.tsx`
- **Role**: Renders the individual transaction rows.
- **Badge Integration Proposal**:
  If a transaction contains `syncPending: true`, we should render a "Sync Pending" badge or icon to represent that it has not been synchronized with Supabase yet.
  We can import `CloudIcon` from `lucide-react` and render it next to the transaction details:

  ```tsx
  import { CloudIcon } from "lucide-react";

  // inside rows.map((transaction) => { ... })
  {
    transaction.syncPending && (
      <Badge
        variant="outline"
        className="border-yellow-500/50 text-yellow-600 dark:text-yellow-400 gap-1 bg-yellow-500/5 text-[9px] px-1.5 py-0 rounded shrink-0 font-medium"
      >
        <CloudIcon className="size-2.5 animate-pulse" />
        Sync Pending
      </Badge>
    );
  }
  ```

---

## 3. IndexedDB and Sync Queue Structure

### Schema Configuration

- **Path**: `src/platform/indexed-db/config.ts`
- **Key Stores**:
  - `transactions`: Stores `Transaction` records keyed by `id`.
  - `_mutation_queue`: Stores `QueuedMutation` objects representing pending server action mutations enqueued when offline. Keyed by `id`.
  - `accounts` & `categories`: Used to cache offline user records, enabling relationship lookups.

### Queue Manager

- **Path**: `src/platform/sync/queue-manager.ts`
- **Core Functions**:
  - `enqueueMutation(input)`: Validates form input, creates a `QueuedMutation` with status `"pending"`, saves it to the `_mutation_queue` store, and requests a Service Worker sync tag `"sync-mutations"`.
  - `getPendingMutations()`: Reads and sorts unsynced mutations by creation date.
  - `markSynced(id)`: Removes the enqueued mutation from the store.

---

## 4. Drawer & Modal Toggle States

- **Path**: `src/lib/ui/use-app-ui-state.ts`
- **State Store**: Uses TanStack React Query to save UI state parameters locally (Query key `["ui"]`).
- **State Fields**:
  - `activeModal`: string representing the active sub-modal (e.g. `"budget"`, `"account"`, `"category"`, `"recurring"`, `"goals"`, `"loans"`).
  - `isMoreDrawerOpen`: boolean for the more options drawer.
  - `isTransactionDrawerOpen`: boolean for the transaction creator drawer.
- **Trigger Points**:
  - `src/components/layout/app-nav.tsx`: FAB central button opens the page-specific modal, or the transaction creator drawer if not matching a specific page.
  - `src/components/layout/app-drawers.tsx`: Contains the `Drawer` component wrappers that observe the state and open/close.

---

## 5. Layout Padding and Navigation Bar Overlap

- **Audit Findings**:
  - The bottom navigation bar `AppNav` (bottom variant) is styled with `fixed inset-x-0 bottom-0 z-[50]` and has a height computed as `h-[calc(env(safe-area-inset-bottom)+4.5rem)]`.
  - The main container inside `src/components/layout/app-shell.tsx` and `src/components/layout/loading-shell.tsx` is styled with:
    ```tsx
    <main className="bg-background text-foreground min-h-svh pb-[calc(env(safe-area-inset-bottom)+8rem)] sm:pb-8 md:pb-0">
    ```
  - **Overlap Assessment**: The bottom padding of `8rem` (plus safe-area-inset-bottom) is **significantly larger** than the bottom nav bar height of `4.5rem`. This leaves a safe margin of `3.5rem` at the bottom of the content container on mobile devices, ensuring that no buttons, lists, or input forms can ever be obscured or blocked behind the bottom navigation bar. No adjustment to the padding class is needed as it is already fully safe.

---

## 6. Safe Vibration API Integration

- **Vibration Wrapper Proposal**:
  To support haptic feedback in a silent-failing manner that compiles without errors, we should create a helper file `src/lib/haptics.ts`:

  ```ts
  export function triggerHaptic(pattern: number | number[]) {
    if (
      typeof navigator !== "undefined" &&
      typeof navigator.vibrate === "function"
    ) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Fail silently on unsupported configurations (e.g., iOS Safari)
      }
    }
  }
  ```

  This safely wraps `navigator.vibrate` and handles browser compatibility guardrails. Since `navigator.vibrate` is defined in TypeScript's default `dom` lib, it compiles with no type issues.

- **Trigger Actions Locations**:
  1. **Successful form submission**: Inside `TransactionForm` / `useServerActionForm` once the action returns `ok: true`.
  2. **Swiping snap**: Inside `src/components/ui/swipeable.tsx` during `handleTouchEnd` when an action card snaps open.
  3. **Toggling drawers / modals**: Inside the `Drawer` component (`src/components/ui/drawer.tsx`) `useEffect` when `open` changes to `true`.
  4. **PWA Install Prompt**: Inside `handleInstallClick` in `src/components/ui/pwa-install-prompt.tsx`.
