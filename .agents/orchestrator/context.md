# Project Context

## Active Context Details

- **App Type**: Next.js App Router (TypeScript, Tailwind, shadcn/ui, Zustand, Supabase, IndexedDB, PWA).
- **Goal**: Implement mobile-first PWA enhancements:
  - R1: Offline Optimistic UI & Sync Pending Badges.
  - R2: Mobile Haptic Feedback.
  - R3: Bottom Navigation Layout Spacing.

## Key Files & Directories

- `ORIGINAL_REQUEST.md`: Verbatim user requirements.
- `src/features/transactions`: Transactions feature folder (including `hooks/useTransactions.ts`, hooks, forms).
- `src/features/dashboard`: Dashboard feature folder.
- `src/lib/pwa`: Service worker & install prompt utilities.
- `src/lib/db`: IndexedDB configuration and generic CRUD helpers.
- `src/app`: App Router layouts & pages.
- `public/sw.js`: Service worker definition.
