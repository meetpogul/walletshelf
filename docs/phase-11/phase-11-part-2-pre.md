# Phase 11 Part 2 Pre-Research: PNPM Monorepo & Capacitor Isolation

This document details the architectural restructure of the codebase into a **pnpm monorepo** and outlines the configuration required to completely isolate the **Capacitor native shell** from Next.js web build assets, relying instead on our `CAP_SERVER_URL` live-load scheme.

---

## 1. PNPM Monorepo Layout & Workspace Specification

To separate concerns, avoid OS-level symlink issues, and support independent scalability, we split the application into a single monorepo structured via native **pnpm workspaces**.

### A. Monorepo Directory Tree

```
expense-manager/ (Root)
├── pnpm-workspace.yaml            # Monorepo packages mapping
├── package.json                   # Root tasks orchestrator
├── pnpm-lock.yaml                 # Consolidated dependency lockfile
├── .npmrc                         # Peer dependency and hoisted settings
│
├── apps/
│   └── web/                       # Next.js Web Application
│       ├── package.json
│       ├── next.config.ts
│       ├── public/                # Web assets & PWA sw.js
│       └── src/                   # Auth, Transactions, Accounts (DDD)
│
└── packages/
    ├── mobile/                    # Capacitor Native Wrapper
    │   ├── package.json
    │   ├── capacitor.config.ts
    │   ├── android/               # Android Studio project
    │   └── ios/                   # Xcode project
    │
    └── e2e/                       # Playwright Test Suite
        ├── package.json
        ├── playwright.config.ts
        └── specs/                 # E2E test files
```

### B. Workspace Setup Files

1. **[`pnpm-workspace.yaml`](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/pnpm-workspace.yaml)**:

   ```yaml
   packages:
     - "apps/*"
     - "packages/*"
   ```

2. **Root [`package.json`](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/package.json)**:
   Contains scripts that orchestrate operations across workspaces using pnpm filters:

   ```json
   {
     "name": "expense-manager-monorepo",
     "private": true,
     "scripts": {
       "dev:web": "pnpm --filter web dev",
       "build:web": "pnpm --filter web build",
       "start:web": "pnpm --filter web start",
       "mobile:sync": "pnpm --filter mobile cap sync",
       "mobile:ios": "pnpm --filter mobile cap open ios",
       "mobile:android": "pnpm --filter mobile cap open android",
       "test:unit": "pnpm --filter web test:run",
       "test:e2e": "pnpm --filter e2e test",
       "lint:all": "pnpm -r lint",
       "format:write": "prettier --write ."
     }
   }
   ```

3. **Workspace `.npmrc`**:
   Configures dependency hoisting and peer resolution limits globally:
   ```ini
   auto-install-peers=true
   strict-peer-dependencies=false
   public-hoist-pattern[]=*eslint*
   public-hoist-pattern[]=*prettier*
   ```

---

## 2. Resolving Symlink & Cross-Platform Issues

Traditional monorepo setups depend on OS-level symlinks (e.g. `lerna`, npm link) to share custom modules. This frequently triggers failures on Windows due to developer permission policies (e.g., `SeCreateSymbolicLinkPrivilege` restrictions) and on macOS filesystems during builds.

- **Native PNPM Links**: pnpm maps workspaces using hard links and content-addressable storage. It injects directories directly into local `node_modules` paths during `pnpm install`, bypassing OS-level permission restrictions.
- **Reference Sharing**: Packages reference each other in `package.json` using the `workspace:*` syntax:
  ```json
  "dependencies": {
    "@expense/web-types": "workspace:*"
  }
  ```

---

## 3. Isolating Capacitor: Independent WebView Architecture

To decouple native builds from Next.js asset compilations, the `/packages/mobile` package is designed to operate completely independently of the Next.js `/apps/web/out` assets folder.

### A. The Live-Load WebView Pattern

Rather than compiling Next.js statically (`output: "export"`) and copy-pasting bundles into iOS/Android native workspace assets, Capacitor is configured to load the Next.js app dynamically over HTTP/HTTPS using `CAP_SERVER_URL`.

```
                    ┌────────────────────────┐
                    │  Capacitor Native App  │
                    │   (iOS / Android OS)   │
                    └───────────┬────────────┘
                                │
                    [WebView Loads URL Endpoint]
                                │
                                ▼
                       {CAP_SERVER_URL}
                                │
         ┌──────────────────────┴──────────────────────┐
   (Local Dev Run)                              (Production Run)
  http://192.168.1.10:3000                     https://expense.app
         │                                             │
         ▼                                             ▼
  WebView connects to                          WebView connects to
  Next.js local server                         Cloud Next.js Host
```

### B. Isolated Mobile Workspace Configuration

1. **[`/packages/mobile/package.json`](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/packages/mobile/package.json)**:

   ```json
   {
     "name": "mobile",
     "version": "1.0.0",
     "private": true,
     "dependencies": {
       "@capacitor/core": "^8.4.0",
       "@capacitor/ios": "^8.4.0",
       "@capacitor/android": "^8.4.0"
     },
     "devDependencies": {
       "@capacitor/cli": "^8.4.0"
     }
   }
   ```

2. **[`/packages/mobile/capacitor.config.ts`](file:///d:/Meet/Learning/Web/Websites/Full%20Website%20React/expense-manager/packages/mobile/capacitor.config.ts)**:

   ```ts
   import type { CapacitorConfig } from "@capacitor/cli";

   const serverUrl = process.env.CAP_SERVER_URL?.trim();

   if (!serverUrl) {
     throw new Error(
       "CAP_SERVER_URL environment variable is required to build the mobile shell.",
     );
   }

   const config: CapacitorConfig = {
     appId: "com.expense.manager",
     appName: "Expense Manager",
     webDir: "www", // Dummy static folder - never actually populated with Next.js code
     server: {
       url: serverUrl,
       cleartext: serverUrl.startsWith("http://"),
       iosScheme: "capacitor",
       androidScheme: "http",
       allowNavigation: ["*.supabase.co", "accounts.google.com"],
     },
     plugins: {
       Keyboard: {
         resize: "body",
         resizeOnFullScreen: true,
       },
     },
   };

   export default config;
   ```

### C. Sync & Deployment Advantages

1. **Zero Asset Copying**: Changing Next.js code in `apps/web` requires zero rebuilds inside the mobile package. The native WebView immediately displays the updated layouts on app relaunch.
2. **Fast App Updates**: Functional updates to forms, styling, or queries bypass the App Store / Google Play review cycle because they are served directly from the hosted Next.js web application server.
3. **Mocks and Fallbacks**: If the device boots offline before `CAP_SERVER_URL` has resolved, the local Service Worker inside the WebView intercepts requests and displays the cached static shell instantly, retaining 100% offline usability.

---

## 4. Architectural Decisions & Open Questions

### Question 1: Package Sharing and Coupling Strategy

How should we share code assets (e.g. types, schema validations, common utils) if we want to extract them or keep dependencies clean?

- **Option A (PNPM Monorepo Workspaces)**: Link local workspace dependencies natively (`workspace:*` inside a single monorepo).
  _Pros_: Instant updates during local development; single unified git repository; pnpm handles hard linking automatically (no OS symlink bugs).
  _Cons_: Higher coupling; all apps/packages live in the same git repository.
- **Option B (Independent Git Libraries)**: Maintain independent git repositories for core packages, and install them directly via pnpm: `pnpm add git+ssh://git@github.com:user/shared-lib.git`.
  _Pros_: Complete codebase decoupling; packages can be versioned and shared with other external projects.
  _Cons_: Developer workflow overhead (requires committing, pushing, and running pnpm updates to propagate changes).
- **Option C (Git Submodules)**: Use Git submodules to pull in shared directories at the filesystem level.
  _Pros_: Code co-located locally without publishing overhead.
  _Cons_: Hard to manage in git (commits detached HEAD state); prone to OS-level symlink and build folder traversal errors on Windows.

### Question 2: Mobile Client Deployment Shell

How should Capacitor resolve UI and application logic?

- **Option A (Live-Load Server URL)**: Point Capacitor config to the hosted server URL (`CAP_SERVER_URL`) and rely on the Service Worker to handle offline HTML/JS caching.
  _Pros_: Instant app updates without App Store reviews; server actions and route navigation work out-of-the-box.
  _Cons_: Requires a network connection on the first boot of the native app before the Service Worker can install and cache resources.
- **Option B (Pure Local Bundle)**: Compile Next.js to a static output (`output: "export"`) and bundle the HTML/JS directly inside the native iOS/Android packages.
  _Pros_: Works 100% offline immediately on first install without requiring server connections.
  _Cons_: Requires rebuilding and submitting a new app release to the App Store for any UI or client change; requires mocking all Next.js server actions as client-side HTTP calls.

### Question 3: Offline Data Caching Storage Engine

Which storage engine should map our local data records?

- **Option A (IndexedDB via idb)**: Standard PWA browser database API.
  _Pros_: Fully compatible across browsers and WKWebView shells; very easy to integrate; low footprint.
  _Cons_: Has no native relational SQL support; queries require writing custom array filters.
- **Option B (Native Capacitor SQLite Plugin)**: Run a native SQLite instance.
  _Pros_: High query speeds; true relational constraints and SQL features.
  _Cons_: Fallback code required for browser environments (PWAs cannot run native plugins), forcing duplicate storage maintenance.

### Question 4: PWA Update Propagation Mechanics

How should users receive updates to static assets precached by the Service Worker?

- **Option A (Silent Lazy Refresh)**: Install the new Service Worker in the background. Content is refreshed only on the next cold start.
  _Pros_: Smooth user experience; zero interruptions.
  _Cons_: Users might browse stale layouts/assets for hours.
- **Option B (Interactive Prompt)**: Show a UI banner or toast notice (`"App update available! Click here to reload."`) immediately upon detecting an update state.
  _Pros_: Assures all users run the latest client features instantly.
  _Cons_: Adds intrusive prompts into user workspaces.
