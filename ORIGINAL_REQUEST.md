# Original User Request

## Initial Request — 2026-06-05T15:22:16+05:30

Implement mobile-first PWA enhancements for the Next.js Expense Manager, focusing on an offline optimistic UI that shows pending transactions with a sync-pending badge, adding haptic feedback for key touch interactions, and resolving layout overlap issues with the bottom navigation bar.

Working directory: d:/Meet/Learning/Web/Websites/Full Website React/expense-manager
Integrity mode: development

## Requirements

### R1. Offline Optimistic UI & Sync Pending Badges

- Modify transaction listing and query logic (e.g., in `useTransactions` and dashboard hooks) to query the `_mutation_queue` IndexedDB store for pending mutations (`createTransactionAction`, `updateTransactionAction`, `deleteTransactionAction`).
- Dynamically merge these pending transactions into the displayed UI list:
  - **Additions**: Render enqueued transactions in the list with a distinct "Sync Pending" status indicator (e.g., a dashed border, muted color, or a small cloud sync badge).
  - **Updates**: Display the modified field values optimistically.
  - **Deletions**: Filter out and hide the deleted transactions from the list immediately.
- Once network connectivity is restored and the background sync completes, the "Sync Pending" indicators should seamlessly disappear.

### R2. Mobile Haptic Feedback (Vibration API)

- Integrate tactile haptic feedback using the HTML5 Vibration API (`navigator.vibrate`) for critical mobile actions.
- Provide a brief haptic vibration (e.g., a single 15ms-25ms pulse or double pulse for success/error states) on:
  - Successful form submission (saving a transaction).
  - Swiping to reveal edit/delete actions.
  - Toggling drawers or modals.
  - Invoking the PWA install prompt.
- Ensure all calls are safely guarded (e.g., checking if `navigator.vibrate` is supported) so they fail silently and do not throw exceptions in desktop browsers or iOS devices that do not support the API.

### R3. Bottom Navigation Layout Spacing

- Audit all app layout shells and pages (e.g., Dashboard, Transactions, Accounts, Budgets) to ensure proper bottom padding is applied matching the height of the bottom navigation bar (`h-[calc(env(safe-area-inset-bottom)+4.5rem)]`).
- Verify that no content (buttons, lists, cards) is hidden behind the bottom navigation bar on mobile viewports.

## Acceptance Criteria

### Offline UI & Sync Indicators

- [ ] Submitting a transaction offline displays it in the list immediately with a visual "Sync Pending" cloud icon or dashed border.
- [ ] Deleting a transaction offline removes it from the list immediately.
- [ ] Restoring online status syncs all pending changes and updates the indicators to synced.

### Mobile Experience

- [ ] Haptic feedback executes successfully on supported devices (Android/PWA) during transaction operations, swiping, and drawer toggles.
- [ ] Haptic feedback calls fail silently without errors on unsupported devices (iOS Safari, desktop).
- [ ] No page content or primary buttons are obscured or blocked by the bottom navigation bar on screens of various sizes.

### Code Quality & Tests

- [ ] The app builds successfully with `pnpm build`.
- [ ] `pnpm lint`, `pnpm typecheck`, and `pnpm test:run` run and pass without errors.
