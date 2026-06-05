# Implementation Plan - Mobile-First PWA Enhancements

This document outlines the strategy and schedule for implementing Offline Optimistic UI, Mobile Haptic Feedback, and Bottom Navigation spacing adjustments.

## Decomposition and Milestones

### Milestone 1: Initial Investigation and Architecture Setup (Analysis)

- **Objective**: Explore the current codebase, especially indexedDB layout, transaction stores, mutation queues, component structure, PWA utilities, layouts, and page structures.
- **Deliverable**: Analysis report on existing mutation queue structure, components to modify, files containing layout shells, and vibration integration points.

### Milestone 2: E2E Test Suite (Dual Track)

- **Objective**: Design and implement a robust opaque-box test suite for mobile experience and offline scenarios.
- **Deliverable**: `TEST_INFRA.md` and `TEST_READY.md` containing tests for feature coverage, boundary conditions, cross-feature combinations, and real-world workloads.

### Milestone 3: Offline Optimistic UI & Sync Pending Badges (R1)

- **Objective**: Update transaction query hooks (`useTransactions`, dashboard, etc.) to merge offline mutations from `_mutation_queue` IndexedDB store and show sync pending statuses.
- **Deliverable**: Working offline transactions UI.

### Milestone 4: Mobile Haptic Feedback (R2)

- **Objective**: Integrate silent-failing haptic feedback via `navigator.vibrate` for critical touch interactions.
- **Deliverable**: Working vibration effects on supported devices.

### Milestone 5: Bottom Navigation Layout Spacing (R3)

- **Objective**: Audit and update layout shells/pages to apply correct padding preventing navigation overlap.
- **Deliverable**: Overlap-free responsive layout on all screens.

### Milestone 6: Verification & Adversarial Hardening (Verification & Tier 5)

- **Objective**: Verify that 100% of E2E tests pass, then run adversarial coverage tests.
- **Deliverable**: Completed product meeting all requirements and verified by the Forensic Auditor.
