import {
  openDB,
  type DBSchema,
  type IDBPDatabase,
  type StoreNames,
  type StoreValue as IdbStoreValue,
} from "idb";

import { claimStoredData } from "./device-data";

import type { Account } from "@/features/accounts/domain/types";
import type { BudgetWithUsage } from "@/features/budgets/domain/types";
import type { Category } from "@/features/categories/domain/types";
import type { Debt } from "@/features/debts/domain/types";
import type { Goal } from "@/features/goals/domain/types";
import type {
  InsightsOverview,
  NotificationSettings,
} from "@/features/insights/domain/types";
import type {
  Loan,
  LoanAnalytics,
  LoanPayment,
} from "@/features/loans/domain/types";
import type { ProjectWithSummary } from "@/features/projects/domain/types";
import type { RecurringRule } from "@/features/recurring/domain/types";
import type {
  DeviceToken,
  Notification,
  ScheduledEvent,
} from "@/features/scheduler/domain/types";
import type { Subscription } from "@/features/subscriptions/domain/types";
import type { Transaction } from "@/features/transactions/domain/types";
import type { WishlistItem } from "@/features/wishlist/domain/types";

export const DB_NAME = "walletshelf";
export const DB_VERSION = 4;

export type SyncStatus = "idle" | "syncing" | "error";

export type SyncMeta = {
  store: string;
  lastSyncedAt: string | null;
  status: SyncStatus;
  error: string | null;
  // The IDs of a list as the server last sent it.
  order?: string[];
};

export type QueuedMutation = {
  id: string;
  action: string;
  actionType: "stateful" | "plain";
  payload: Record<string, string>;
  invalidateKeys: string[][];
  store: string;
  rollbackData: unknown;
  status: "pending" | "failed" | "applied" | "syncing";
  // A "failed" change that was only out of date: nothing to retry.
  skipped?: boolean;
  userId?: string;
  createdAt: string;
  lastAttemptAt: string | null;
  attempts: number;
  error: string | null;
};

export type ProfileRow = {
  id: string;
  daily_limit: number | null;
};

export type InsightsOverviewRecord = {
  id: "current";
  value: InsightsOverview;
};

export interface AppDatabaseSchema extends DBSchema {
  accounts: {
    key: string;
    value: Account;
    indexes: { "by-updated-at": string };
  };
  categories: {
    key: string;
    value: Category;
    indexes: { "by-type": string; "by-updated-at": string };
  };
  transactions: {
    key: string;
    value: Transaction;
    indexes: {
      "by-account": string;
      "by-date": string;
      "by-updated-at": string;
    };
  };
  budgets: {
    key: string;
    value: BudgetWithUsage;
    indexes: { "by-updated-at": string };
  };
  goals: {
    key: string;
    value: Goal;
    indexes: { "by-updated-at": string };
  };
  projects: {
    key: string;
    value: ProjectWithSummary;
    indexes: { "by-updated-at": string };
  };
  wishlist: {
    key: string;
    value: WishlistItem;
    indexes: { "by-goal": string; "by-updated-at": string };
  };
  loans: {
    key: string;
    value: LoanAnalytics;
    indexes: { "by-updated-at": string };
  };
  loan_rows: {
    key: string;
    value: Loan;
    indexes: { "by-updated-at": string };
  };
  loan_payments: {
    key: string;
    value: LoanPayment;
    indexes: { "by-loan": string; "by-updated-at": string };
  };
  debts: {
    key: string;
    value: Debt;
    indexes: { "by-updated-at": string };
  };
  subscriptions: {
    key: string;
    value: Subscription;
    indexes: { "by-updated-at": string };
  };
  recurring_rules: {
    key: string;
    value: RecurringRule;
    indexes: { "by-updated-at": string };
  };
  scheduled_events: {
    key: string;
    value: ScheduledEvent;
    indexes: {
      "by-due-date": string;
      "by-status": ScheduledEvent["status"];
      "by-updated-at": string;
    };
  };
  notifications: {
    key: string;
    value: Notification;
    indexes: {
      "by-status": Notification["status"];
      "by-updated-at": string;
    };
  };
  device_tokens: {
    key: string;
    value: DeviceToken;
    indexes: { "by-updated-at": string };
  };
  notification_settings: {
    key: string;
    value: NotificationSettings;
    indexes: { "by-updated-at": string };
  };
  profiles: {
    key: string;
    value: ProfileRow;
    indexes: Record<string, never>;
  };
  insights_overview: {
    key: string;
    value: InsightsOverviewRecord;
    indexes: Record<string, never>;
  };
  _sync_meta: {
    key: string;
    value: SyncMeta;
    indexes: Record<string, never>;
  };
  _mutation_queue: {
    key: string;
    value: QueuedMutation;
    indexes: {
      "by-created-at": string;
      "by-status": "pending" | "syncing" | "failed";
    };
  };
}

export type StoreName = StoreNames<AppDatabaseSchema>;
export type StoreValue<TStore extends StoreName> = IdbStoreValue<
  AppDatabaseSchema,
  TStore
>;

let dbPromise: Promise<IDBPDatabase<AppDatabaseSchema>> | null = null;

export function isIndexedDBSupported() {
  return typeof window !== "undefined" && "indexedDB" in window;
}

export async function getDatabase() {
  if (!isIndexedDBSupported()) {
    throw new Error("IndexedDB is not available in this runtime.");
  }

  if (!dbPromise) {
    dbPromise = openDB<AppDatabaseSchema>(DB_NAME, DB_VERSION, {
      upgrade(database) {
        if (database.objectStoreNames.contains("example_records" as never)) {
          database.deleteObjectStore("example_records" as never);
        }

        createStore(database, "accounts", [["by-updated-at", "updated_at"]]);
        createStore(database, "categories", [
          ["by-type", "type"],
          ["by-updated-at", "updated_at"],
        ]);
        createStore(database, "transactions", [
          ["by-account", "account_id"],
          ["by-date", "date"],
          ["by-updated-at", "updated_at"],
        ]);
        createStore(database, "budgets", [["by-updated-at", "updated_at"]]);
        createStore(database, "goals", [["by-updated-at", "updated_at"]]);
        createStore(database, "projects", [["by-updated-at", "updated_at"]]);
        createStore(database, "wishlist", [
          ["by-goal", "savings_goal_id"],
          ["by-updated-at", "updated_at"],
        ]);
        createStore(database, "loans", [["by-updated-at", "updated_at"]]);
        createStore(database, "loan_rows", [["by-updated-at", "updated_at"]]);
        createStore(database, "loan_payments", [
          ["by-loan", "loan_id"],
          ["by-updated-at", "updated_at"],
        ]);
        createStore(database, "debts", [["by-updated-at", "updated_at"]]);
        createStore(database, "subscriptions", [
          ["by-updated-at", "updated_at"],
        ]);
        createStore(database, "recurring_rules", [
          ["by-updated-at", "updated_at"],
        ]);
        createStore(database, "scheduled_events", [
          ["by-due-date", "due_date"],
          ["by-status", "status"],
          ["by-updated-at", "updated_at"],
        ]);
        createStore(database, "notifications", [
          ["by-status", "status"],
          ["by-updated-at", "updated_at"],
        ]);
        createStore(database, "device_tokens", [
          ["by-updated-at", "last_refreshed_at"],
        ]);
        createStore(database, "notification_settings", [
          ["by-updated-at", "updated_at"],
        ]);
        createStore(database, "profiles");
        createStore(database, "insights_overview");
        createStore(database, "_sync_meta", [], "store");
        createStore(database, "_mutation_queue", [
          ["by-created-at", "createdAt"],
          ["by-status", "status"],
        ]);
      },
    });
  }

  const database = await dbPromise;
  await claimStoredData(database);

  return database;
}

export async function closeDatabase() {
  const db = await dbPromise;
  db?.close();
  dbPromise = null;
}

function createStore(
  database: IDBPDatabase<AppDatabaseSchema>,
  name: StoreName,
  indexes: Array<[string, string]> = [],
  keyPath = "id",
) {
  if (database.objectStoreNames.contains(name)) {
    return;
  }

  const store = database.createObjectStore(name, { keyPath });

  for (const [indexName, indexPath] of indexes) {
    store.createIndex(indexName as never, indexPath);
  }
}
