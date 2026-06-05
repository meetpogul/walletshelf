# Project: Mobile-First PWA Enhancements

## Architecture

- **Offline Optimistic UI**: Modify query logic in transaction listing (specifically `useTransactions` and dashboard) to query the IndexedDB `_mutation_queue` for pending mutations and dynamically merge them.
- **tactile Haptic Feedback**: Integrate vibration patterns via `navigator.vibrate` for critical touch events in a silent-failing manner.
- **Layout Spacing**: Add proper padding matching the height of the bottom navigation bar (`h-[calc(env(safe-area-inset-bottom)+4.5rem)]`) to prevent obscuring content.

## Milestones

| #   | Name                     | Scope                                                              | Dependencies | Status      |
| --- | ------------------------ | ------------------------------------------------------------------ | ------------ | ----------- |
| 1   | Initial Investigation    | Analysis of codebase structure, state management, and layout       | None         | DONE        |
| 2   | E2E Test Suite           | Design Category-Partition and BVA tests in e2e track               | M1           | DONE        |
| 3   | Offline UI & Badges      | Implement offline mutation merging and sync badges in transactions | M2           | IN_PROGRESS |
| 4   | Mobile Haptic Feedback   | Integrate Vibration API on supported actions                       | M2           | IN_PROGRESS |
| 5   | Layout Spacing           | Correct bottom layout padding in app shell                         | M2           | IN_PROGRESS |
| 6   | Verification & Hardening | Final E2E pass and Tier 5 challenger hardening                     | M3, M4, M5   | PLANNED     |

## Interface Contracts

- `useTransactions`:
  - Return type: Query result containing `data` of type `Transaction[]` (merged with optimistic mutations).
  - Added fields: `syncPending?: boolean` indicating if the transaction is pending local sync.
- Haptic Feedback:
  - Function: `triggerHaptic(pattern: number | number[])`
  - Guarded against unsupported platforms (`navigator.vibrate` check).

## Code Layout

- `src/features/transactions/hooks/use-transactions.ts`: Custom hook for transactions list.
- `src/features/transactions/components/transaction-list.tsx`: Transaction list UI element.
- `src/components/layout/app-shell.tsx`: Main layout wrapper.
- `src/components/ui/swipeable.tsx`: Swipe gesture component.
- `src/components/ui/pwa-install-prompt.tsx`: PWA install banner/drawer.
