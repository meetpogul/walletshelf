# Phase 11 Part 4 Pre-Research: 98+% Unit Testing & 100% E2E PWA Verification

This document specifies the strategies, configurations, and verification scenarios required to achieve **98+% Unit Test Coverage** and **100% E2E Feature, PWA, Caching, and Synchronization coverage**, while resolving pipeline bugs in the CI/CD environment.

---

## 1. Achieving 98+% Unit Test Coverage

To reach the 98% coverage threshold, we expand test execution to cover every logic branch, file mapper, custom hook, and state reducer.

### A. Testing Strategy by Code Layer

| Code Layer                   | Target Coverage | Testing Methodology                                                                                                                                             |
| ---------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Domain Entities & Values** | **100%**        | Verify business rules, calculations (e.g. loan interest splits, amortization tables), domain invariants, and Zod schemas using parameterized tests (`it.each`). |
| **Application Use Cases**    | **100%**        | Orchestrate workflows using `InMemoryRepository` mocks. Verify inputs validation, event dispatcher calls, and exceptions handling.                              |
| **Custom Hooks**             | **95%**         | Test React custom hooks (e.g., `useAccounts`, `useTransactions`) using `@testing-library/react` `renderHook` with custom mock query wrappers.                   |
| **UI Components**            | **95%**         | Validate inputs, button triggers, form submissions, states (loading, error, empty), skeletons, and error boundaries.                                            |
| **Infrastructure & Helpers** | **95%**         | Verify data mappers, formatters, rate limiters, and utility functions.                                                                                          |

### B. Enforcing Coverage Thresholds (`vitest.config.ts`)

Set the coverage verification gates to prevent PR merges if coverage drops below the 98% threshold:

```ts
// vitest.config.ts
export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      thresholds: {
        statements: 98,
        branches: 98,
        functions: 98,
        lines: 98,
      },
    },
  },
});
```

### C. Unit Testing Scheduled Notifications & Timer Precision

To verify that scheduled alerts are triggered exactly on time and duplicates are prevented, the scheduler engine undergoes strict time-precision testing in Vitest.

1. **System Time Freeze and Time Travel**:
   We lock the environment clock using Vitest's fake timers to prevent system time shifts from causing test flakiness:

   ```ts
   import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
   import { checkAndTriggerSchedules } from "../scheduler-engine";
   import { mockNotificationSender } from "../mocks";

   describe("Scheduler Notification Precision", () => {
     beforeEach(() => {
       vi.useFakeTimers();
       // Freeze clock exactly at midnight of due date minus 1 hour
       vi.setSystemTime(new Date("2026-06-01T23:00:00Z"));
       vi.clearAllMocks();
     });

     afterEach(() => {
       vi.useRealTimers();
     });
   });
   ```

2. **Premature Triggers Guard**:
   Assert that the cron check does **not** create a notification before the scheduled date/time is reached:

   ```ts
   it("does not trigger notifications prematurely", async () => {
     // Rule is scheduled for 2026-06-02T00:00:00Z
     await checkAndTriggerSchedules();

     expect(mockNotificationSender.sendPush).not.toHaveBeenCalled();
   });
   ```

3. **On-Time Trigger Verification**:
   Time travel exactly to the due date and assert immediate notification dispatch:

   ```ts
   it("triggers notifications immediately when the due date is reached", async () => {
     // Advance time by 1 hour (exactly to 2026-06-02T00:00:00Z)
     vi.advanceTimersByTime(1000 * 60 * 60);

     await checkAndTriggerSchedules();

     expect(mockNotificationSender.sendPush).toHaveBeenCalledTimes(1);
     expect(mockNotificationSender.sendPush).toHaveBeenCalledWith(
       expect.objectContaining({
         title: "EMI Payment Due",
         body: "Your loan payment of ₹15,000 is due today.",
       }),
     );
   });
   ```

4. **Idempotency & Double-Trigger Prevention**:
   Ensure that running the checker multiple times on the target day does not spawn duplicate notifications:

   ```ts
   it("enforces idempotency and prevents duplicate alerts", async () => {
     // Advance time to due date
     vi.advanceTimersByTime(1000 * 60 * 60);

     // Call scheduler multiple times
     await checkAndTriggerSchedules();
     await checkAndTriggerSchedules();
     await checkAndTriggerSchedules();

     // Only 1 notification should be dispatched
     expect(mockNotificationSender.sendPush).toHaveBeenCalledTimes(1);
   });
   ```

---

## 2. 100% E2E, PWA, and Offline-Online Sync Testing

To ensure the application functions perfectly on mobile and desktop wrappers, the E2E suite verifies PWA parameters, Service Worker lifecycles, and synchronization operations.

```
                  ┌───────────────────────────────┐
                  │       E2E Test Execution      │
                  └───────────────┬───────────────┘
         ┌────────────────────────┼────────────────────────┐
         ▼                        ▼                        ▼
  [PWA Lifecycle]          [Offline Queue]          [Refresh Caches]
  - manifest.json          - setOffline(true)       - Hard Reload (F5)
  - sw.js precache         - Create operations      - Zustand Hydrate
  - beforeinstall          - Sync execution         - Offline display
```

### A. PWA & Service Worker Config Testing

- **Manifest Audit**: Retrieve and parse `/manifest.json` dynamically using Playwright and assert details:
  ```ts
  const response = await page.request.get("/manifest.json");
  const manifest = await response.json();
  expect(manifest.short_name).toBe("Kharcha");
  expect(manifest.display).toBe("standalone");
  ```
- **Service Worker Cache Checks**: Programmatically verify the Service Worker is registered, active, and contains precached static resources inside its cache storage:
  ```ts
  const cacheKeys = await page.evaluate(async () => {
    const keys = await window.caches.keys();
    const staticCache = keys.find((k) => k.startsWith("static-"));
    if (!staticCache) return [];
    const cache = await window.caches.open(staticCache);
    const requests = await cache.keys();
    return requests.map((r) => new URL(r.url).pathname);
  });
  expect(cacheKeys).toContain("/manifest.json");
  ```

### B. Offline Caching, Sync, and Queue Testing

- **Optimistic UI Validation**: Disconnect network (`context.setOffline(true)`), perform writes, and verify immediate render in the DOM with a sync pending badge (`data-testid="sync-pending-badge"`).
- **FIFO Sync Processing**: Insert multiple records while offline, verify the local mutation queue order, reconnect (`context.setOffline(false)`), and assert records post in the exact order of creation.
- **Background Sync Triggering**: Assert that triggering a background sync tag (`sync-mutations`) successfully executes synchronization tasks.

### C. Reload & Cache Verification (HTML and Data)

- **Offline Hard Reload (F5)**: With network disconnected, trigger page reload (`page.reload()`). Assert that the page loads instantly from Cache Storage (serving cached static shell) rather than displaying a browser network connection failure screen.
- **Zustand & IndexedDB Re-Hydration**: Verify that upon reloading, local data from IndexedDB hydrates the Zustand store correctly, populating lists immediately before the API background revalidation completes.

---

## 3. Resolving CI/CD Pipeline Failures

We analyze and resolve common issues that cause unit and E2E tests to fail in cloud environments (e.g. GitHub Actions, Vercel CI).

### A. Timezone Consistency

- **Issue**: Tests comparing date formats fail in CI because local developer environments run on custom timezones (e.g., IST) while CI runs on UTC.
- **Solution**: Enforce a global timezone at the top of the Vitest configuration and inside shell runners:
  ```ts
  // test/setup.ts
  process.env.TZ = "Asia/Kolkata"; // Set consistent execution timezone
  ```

### B. Mocking Next.js Server Modules in Client Tests

- **Issue**: Client-side jsdom unit tests fail when importing server-only or Next.js headers modules.
- **Solution**: Mock the compilation boundaries in `test/setup.ts`:
  ```ts
  vi.mock("next/headers", () => ({
    headers: () => new Headers(),
    cookies: () => new Map(),
  }));
  ```

### C. Playwright Resource Limits in CI

- **Issue**: E2E browser runs crash on low-end cloud runners due to CPU starvation when running tests concurrently.
- **Solution**: Configure `playwright.config.ts` to restrict workers count in CI:
  ```ts
  workers: process.env.CI ? 1 : undefined, // Force sequential execution in CI
  retries: process.env.CI ? 2 : 0,         // Allow retries for flakiness
  ```
- **Fallback Mocks**: If running a real Supabase backend is impossible in CI, redirect routes to MSW or local JSON mocks using Playwright routing.

---

## 4. Architectural Decisions & Open Questions

### Question 1: E2E Backend Mocking in CI Environments

What is the best method to simulate Supabase and APIs in CI?

- **Option A (Playwright Route Interceptors)**: Intercept network routes directly inside test files using `page.route('**/api/*', ...)` or `page.route('**/v1/auth/*', ...)`.
  _Pros_: Very easy to manage per spec file; no extra dependencies or servers to start.
  _Cons_: Duplicates intercept declarations across multiple spec files; doesn't intercept background network calls not initiated by the browser page.
- **Option B (Mock Service Worker - MSW)**: Run MSW inside the Next.js process during the E2E build.
  _Pros_: Intercepts network calls globally inside both the client browser and Next.js server actions; mocks are centralized.
  _Cons_: Requires configuring conditional MSW setups in production Next.js build templates.
- **Option C (Local Supabase Emulator CLI)**: Start the Supabase CLI Docker emulator in the CI container before executing tests.
  _Pros_: 100% realistic; tests database triggers, schema validations, and RLS policies accurately.
  _Cons_: Extremely slow (takes 2+ minutes to start Docker containers); can be flaky on low-spec GitHub Action runners.

### Question 2: Strategy for 98+% Unit Test Hook Coverage

How should we test custom complex hooks (like `useIndexedListQuery` or `useDebts`)?

- **Option A (Isolated Hook Rendering)**: Use `@testing-library/react`'s `renderHook` helper and mock the underlying indexedDB and network query client outputs.
  _Pros_: Tests hook logic directly; easily hits 100% code branch coverage for the hook file itself.
  _Cons_: Verbose provider mock setups (requires wrapping in QueryClientProvider, IndexedDB mock context, etc.).
- **Option B (Indirect Component Testing)**: Test hooks indirectly by rendering the UI components that utilize them.
  _Pros_: Verifies hooks in real-world visual integration states; simpler test setup.
  _Cons_: Hard to trigger specific hook branch errors (e.g. database indexing failures) through visual UI actions alone.

### Question 3: Playwright E2E Database Isolation Strategy

How should we ensure parallel running E2E tests do not interfere with each other's database records?

- **Option A (Dynamic User ID Partitioning)**: Auto-generate random email addresses (e.g. `test-user-UUID@example.com`) for each test class execution context.
  _Pros_: 100% clean data isolation; test runs can execute concurrently.
  _Cons_: Generates orphaned test user rows in Supabase auth and data tables that require periodic cleanup sweep runs.
- **Option B (Database Truncation Script)**: Execute a database cleanup script (`pnpm db:clean`) before and after each test suite runs.
  _Pros_: Keeps the database size clean and minimal.
  _Cons_: Forces serial (non-concurrent) test runs to prevent transaction collisions.

### Question 4: Testing Dynamic Push Notifications in E2E

How should we verify push notification dispatch and delivery?

- **Option A (Notification API Spying)**: Intercept and stub the browser's native `Notification.requestPermission` and `navigator.serviceWorker.showNotification` inside Playwright.
  _Pros_: Focuses strictly on client-side visual display logic.
  _Cons_: Bypasses verification of the actual Supabase Edge function and FCM delivery dispatch servers.
- **Option B (FCM API Mock Server)**: Stub the external Google FCM service, verifying that our Next.js backend generates correct payloads.
  _Pros_: Tests backend trigger paths end-to-end.
  _Cons_: Verbose integration configuration; requires managing mock server endpoints in code.
