# Expense Manager

Modern Next.js App Router expense manager with an offline-first PWA foundation
and pragmatic feature/domain architecture.

## Stack

- **Framework**: Next.js 16 with App Router
- **Language**: TypeScript
- **Package Manager**: pnpm
- **Native Wrapper**: Capacitor (Android/iOS integration)
- **PWA Capabilities**: Service worker, offline manifest, and custom notification handlers
- **Styling**: Tailwind CSS v4 and shadcn/ui source components
- **Global State**: Zustand
- **Database**: Offline-first IndexedDB (`idb`) & Supabase backend auth/data synchronization
- **Forms**: React Hook Form with Zod validation
- **Testing**: Vitest, React Testing Library, and Playwright (E2E)
- **Code Quality**: ESLint, Prettier, Husky, and lint-staged

## Folder Structure

```text
.
|-- public/
|   |-- icons/
|   |   |-- icon-180.png
|   |   |-- icon-192.png
|   |   |-- icon-384.png
|   |   `-- icon-512.png
|   |-- manifest.json
|   |-- offline.html
|   `-- sw.js
|-- src/
|   |-- app/
|   |   |-- favicon.ico
|   |   |-- globals.css
|   |   |-- layout.tsx
|   |   `-- page.tsx
|   |-- components/
|   |   |-- layout/
|   |   |-- service-worker-registration.tsx
|   |   `-- ui/
|   |-- features/
|   |   |-- auth/
|   |   |   |-- components/
|   |   |   `-- server/
|   |   `-- finance/
|   |       |-- components/
|   |       |-- domain/
|   |       `-- server/
|   |-- lib/
|   |   |-- db/
|   |   |   |-- config.ts
|   |   |   |-- crud.ts
|   |   |   `-- index.ts
|   |   |-- pwa/
|   |   |   |-- index.ts
|   |   |   |-- install.ts
|   |   |   `-- register.ts
|   |   |-- notifications/
|   |   |   |-- index.ts
|   |   |   |-- permissions.ts
|   |   |   |-- show.ts
|   |   |   `-- types.ts
|   |   |-- theme/
|   |   |   `-- tokens.ts
|   |   `-- utils/
|   |       |-- cn.ts
|   |       `-- index.ts
|   `-- store/
|       |-- counter-store.ts
|       `-- index.ts
|-- test/
|   `-- setup.ts
|-- .env.example
|-- .husky/
|   `-- pre-commit
|-- .prettierignore
|-- .prettierrc
|-- components.json
|-- eslint.config.mjs
|-- next.config.ts
|-- package.json
|-- postcss.config.mjs
`-- tsconfig.json
```

## Getting Started

### 1. Prerequisites

- **Node.js**: Verify version in `.nvmrc`.
- **pnpm**: Ensure `pnpm` is installed globally (`npm i -g pnpm`).

### 2. Environment Setup

Copy the example environment file to `.env.local` and configure your credentials:

```bash
cp .env.example .env.local
```

### 3. Git Safeguards (Do Not Commit)

To keep credentials and logs secure, the following files are excluded from Git via `.gitignore`:

- **Local Env Files**: `.env.local`, `.env` (contains API keys/secrets)
- **Service Account Keys**: Firebase service account JSON files (`*-firebase-adminsdk-*.json`)
- **App Credentials**: Native config files (`google-services.json`, `GoogleService-Info.plist`, or `firebase.js`)
- **Logs & Temp Scripts**: Dev log files (`*.log`) and scratch testing files (e.g., `test-insert.ts`)

Always verify your `git status` before committing to avoid pushing credentials.

### 4. Running the Development Server

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000` to preview.

## Production PWA Check

The service worker only registers in production to keep development predictable.

```bash
pnpm build
pnpm start
```

Load the app once, then test offline mode from browser dev tools. Navigations use
a network-first strategy with an offline fallback, static assets use cache-first,
and other same-origin GET requests use stale-while-revalidate.

## PWA Helpers

Use `src/lib/pwa` for install prompt and service worker utilities. Use
`src/lib/notifications` for typed notification permission checks and local
notification display. Notification permission is never requested automatically;
call `requestNotificationPermission()` only from a user action such as a button.

## Common Commands

- **Development**: `pnpm dev` - Start Next.js dev server.
- **Production Build**: `pnpm build` - Compile production bundle.
- **Start Production**: `pnpm start` - Run the production-built application.
- **Testing**:
  - `pnpm test` - Run unit tests (interactive watch mode).
  - `pnpm test:run` - Run unit/integration tests once.
  - `pnpm test:e2e` - Run Playwright end-to-end tests.
  - `pnpm test:e2e:ui` - Open Playwright interactive E2E UI.
- **Code Quality**:
  - `pnpm lint` - Run ESLint checks.
  - `pnpm typecheck` - Run TypeScript compiler checks.
  - `pnpm format` - Auto-format the codebase with Prettier.
  - `pnpm check` - Sequentially run linting, type-checking, and tests.
- **Mobile Wrappers**:
  - `pnpm cap:build` - Sync the web build files to Capacitor native wrappers.
  - `pnpm cap:android` - Open the project in Android Studio.

## UI System

Tailwind tokens live in `src/app/globals.css`. shadcn/ui is configured in
`components.json`, with reusable primitives in `src/components/ui`. Brand or
white-label customization can be done by overriding CSS variables, for example
with the included `.theme-brand` class.

## Feature Architecture

Reusable platform code stays shared under `src/lib` and `src/components`.
Business rules, schemas, feature queries, mutations, server actions, and
feature-specific UI live under `src/features/<feature>`. Keep new domains small:
extract shared helpers only when multiple domains need the same concept for the
same reason.
