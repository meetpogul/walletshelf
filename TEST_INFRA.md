# E2E Test Infrastructure & Methodology

This document outlines the design, execution, and structure of the End-to-End (E2E) test suite for the Next.js Expense Manager Progressive Web Application (PWA).

## 1. Architecture & Technology Stack

The E2E test suite is built on top of:

- **Playwright Test**: A robust framework for cross-browser E2E testing.
- **TypeScript**: Ensuring type safety for test scripts and selectors.
- **Zustand & IndexedDB Mocks**: To control state and verify client-side storage transitions.

### Directory Structure

```
e2e/
├── .auth/                   # Cached authentication states
├── auth/                    # Authentication flow tests
├── cross-feature/           # Responsive and edge case validations
├── features/                # Domain-specific feature test suites
│   ├── accounts/
│   ├── budgets/
│   ├── categories/
│   ├── transactions/
│   └── pwa-enhancements.spec.ts  # E2E tests for Offline, Haptics, and Spacing (New)
├── helpers/                 # Common test utilities, form fillers, and constants
│   ├── auth.ts
│   ├── cleanup.ts
│   ├── constants.ts
│   └── forms.ts
├── pwa/                     # Service worker specific tests
│   └── service-worker.spec.ts
├── scripts/
│   └── run.ps1              # Core PowerShell test runner
├── playwright.config.ts     # Main Playwright test configuration
└── playwright.sw.config.ts  # Playwright configuration for service worker tests
```

---

## 2. PWA Feature Test Strategy (Dual Track)

### Track A: Offline UI & Synchronisation (R1)

- **Objective**: Verify that the application supports optimistic client-side execution when offline, queues actions in IndexedDB, displays pending indicators, and syncs automatically when online.
- **Playwright Isolation**:
  - `page.context().setOffline(true)` to disconnect the browser context from the network.
  - Inject test data and assert that the UI enqueues mutations to the `_mutation_queue` IndexedDB store.
  - Verify that offline-created items appear immediately in the DOM marked by a `data-testid="sync-pending-badge"` or a dashed border.
  - Perform updates/deletes in offline mode and assert immediate DOM reflections.
  - Restore connectivity via `page.context().setOffline(false)` and assert that the pending badges disappear upon successful background synchronisation.

### Track B: Mobile Haptic Feedback (R2)

- **Objective**: Ensure that touch interactions on mobile devices trigger physical haptic vibration cues using the Vibration API without crashing desktop/iOS browsers.
- **API Mocking**:
  - Inject a script using `page.addInitScript()` to intercept `navigator.vibrate` calls and record invocation patterns to a global `window.__vibrations` array.
  - Assert that vibrations are recorded for:
    1. Successful transaction creation (Toast display/form save).
    2. Swiping transaction items to reveal action options.
    3. Toggling modal drawers (e.g. Transaction creation, navigation drawer).
    4. Invoking the PWA installation dialog.
- **Fallback Verification**:
  - Programmatically delete `navigator.vibrate` using `delete (navigator as any).vibrate` to simulate iOS or unsupported desktop configurations.
  - Trigger all target actions and verify that no runtime JavaScript errors are thrown.

### Track C: Bottom Layout Overlap Audit (R3)

- **Objective**: Prevent mobile navigation bars from obscuring primary action buttons, inputs, or content.
- **Device Emulation**:
  - Configure viewport matching `Pixel 5` or `iPhone 12` dimensions (375x812 with safe area bottom).
  - Loop through core routes (`/`, `/transactions`, `/accounts`, `/budgets`).
  - Retrieve the computed padding-bottom of the main `<main>` container shell.
  - Assert that computed padding-bottom is greater than or equal to `72px` (`4.5rem`) to ensure content is fully elevated above the fixed bottom navigation bar (`h-[calc(env(safe-area-inset-bottom)+4.5rem)]`).

---

## 3. Environment & Running Tests

### Prerequisites

Make sure the environment variables are set in `.env.local` or active environment variables:

```bash
E2E_TEST_USER_EMAIL="your-test-user@example.com"
E2E_TEST_USER_PASSWORD="your-secure-password"
```

### Execution Commands

- **Run all E2E tests**:

  ```bash
  pnpm test:e2e
  ```

- **Run specifically PWA enhancement tests**:

  ```bash
  powershell -NoProfile -File e2e/scripts/run.ps1 pwa
  ```

- **Run tests in interactive UI Mode**:

  ```bash
  pnpm test:e2e:ui
  ```

- **Show HTML Reports**:
  ```bash
  pnpm test:e2e:report
  ```
