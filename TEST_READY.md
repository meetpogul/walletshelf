# E2E Test Readiness & Checklist

This file serves as a verification checklist confirming that E2E tests for the new PWA enhancements have been fully designed and integrated into the test runner.

## 1. Test Locations & Spec Files

| Requirement         | Test Description                                                                         | Spec File Path                          |
| ------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------- |
| **R1 (Offline UI)** | Optimistic creations, updates, deletions and online-sync status transitions.             | `e2e/features/pwa-enhancements.spec.ts` |
| **R2 (Haptics)**    | Vibration feedback trigger points on submit, swipe, toggle, install and fallback guards. | `e2e/features/pwa-enhancements.spec.ts` |
| **R3 (Spacing)**    | Viewport audits of Dashboard, Transactions, Accounts, and Budgets spacing.               | `e2e/features/pwa-enhancements.spec.ts` |

---

## 2. Test Execution Command

To run the PWA and mobile-first enhancements E2E tests:

```bash
powershell -NoProfile -File e2e/scripts/run.ps1 pwa
```

_Note: Since the feature implementations are pending, the assertions themselves are expected to fail, but the test suite must compile and execute successfully._

---

## 3. Implementation Verification Checklist

Use the following checklist to verify correct behaviour once features are developed:

### R1. Offline Optimistic UI & Sync Badges

- [ ] UI merges enqueued mutations from the `_mutation_queue` IndexedDB store.
- [ ] Offline additions display a "Sync Pending" badge or dashed border immediately.
- [ ] Offline updates update DOM values immediately.
- [ ] Offline deletions remove elements from the DOM immediately.
- [ ] restablishing network connection triggers a background sync that runs server actions, processes mutations in order, and hides the "Sync Pending" indicator.

### R2. Mobile Haptic Feedback

- [ ] Tactile feedback is triggered via `navigator.vibrate` (single/double pulse pattern) for saving transactions, swiping rows, toggling drawers (Add/More), and invoking install prompts.
- [ ] Safe checks (e.g., checks for browser support) are implemented, ensuring no uncaught exceptions are thrown on iOS or desktop devices.

### R3. Bottom Navigation Layout Spacing

- [ ] Layout templates have padding-bottom matching navigation height.
- [ ] Content elements and CTA buttons are never obscured or overlapped by the bottom navigation bar on mobile viewports.
