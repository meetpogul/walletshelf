# Phase 10: Unified Financial Features — Document Index

## Overview

This document set describes the full requirements, data architecture, user flows, and edge cases for **Phase 10** of the Kharcha personal finance app. The goal of this phase is to unify four previously separate modules — **Loans**, **Debts**, **Subscriptions**, and **Recurring Rules** — under a single scheduling and ledger framework.

These documents are written to be consumed by an AI assistant or developer implementing the feature. Read them in order.

---

## Document Structure

| File                  | Title                      | Purpose                                                       |
| --------------------- | -------------------------- | ------------------------------------------------------------- |
| `00_INDEX.md`         | This file                  | Navigation and summary                                        |
| `01_ARCHITECTURE.md`  | Unified Architecture       | Core concepts, class diagram, module relationships            |
| `02_LOANS.md`         | Loans Module               | Bank & informal loans, EMI, interest, prepayment, foreclosure |
| `03_DEBTS.md`         | Debts Module               | Person-based debt accounts, direction, repayment, settlement  |
| `04_SUBSCRIPTIONS.md` | Subscriptions Module       | Recurring service payments, foreign currency, cancellation    |
| `05_RECURRING.md`     | Recurring & Other Module   | Standard recurring rules and notification-only rules          |
| `06_NOTIFICATIONS.md` | Notification System        | FCM push + in-app log, delivery, device tokens                |
| `07_SCHEMA.md`        | Database Schema            | Full Supabase/PostgreSQL table definitions with RLS notes     |
| `08_EDGE_CASES.md`    | Edge Cases & Rules         | System-wide constraints, deduplication, offline behaviour     |
| `09_UX_DECISIONS.md`  | UX & Simple/Advanced Split | What is shown by default vs hidden in advanced options        |

---

## Key Principles

1. **Single scheduler** — All repeating events (EMIs, debt reminders, subscription renewals, bills) are driven by one `recurring_rules` table. Feature-specific details live in linked tables (`loans`, `debts`, `subscriptions`).

2. **Ledger accuracy** — Every monetary event that touches a real bank account must post a transaction to the ledger. Non-cash events (barter settlements, forgiven debts, notification-only rules) must explicitly not post to the ledger.

3. **User control over automation** — No transaction is posted without user awareness. Auto-post rules still generate a notification the user can review. Manual approval rules require explicit user confirmation.

4. **Simple by default, advanced on demand** — Each module exposes a minimal creation form. Advanced configuration (interest type, penalty mode, foreign currency, skip behaviour) is collapsed under an "Advanced Options" toggle.

5. **Transparent records** — Debt accounts show two running totals (amounts given vs. amounts received) plus a net balance. All reschedules are logged with timestamps. All settlements are logged with notes.

---

## Tech Stack Context

- **Frontend**: Next.js (PWA)
- **Backend / Database**: Supabase (PostgreSQL + RLS + Edge Functions)
- **Push Notifications**: Firebase Cloud Messaging (FCM) triggered via Supabase Edge Functions
- **Currency API**: Free currency API for USD, CAD, EUR → INR conversion
- **Auth**: Supabase Auth (single user per account, no multi-user sharing in v1)
- **Locale**: Indian Rupee (INR) primary currency, ₹ formatting throughout

---

## Out of Scope for v1

- Group debts (trip splitting across multiple people)
- Joint/shared account EMI splitting
- Bank statement import / CSV reconciliation
- Multi-user access or shared accounts
- React Native / native mobile app (PWA only for now)
