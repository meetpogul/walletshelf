import type { TransactionType } from "../domain/types";

export type TransactionRecord = {
  id: string;
  account_id: string;
  category_id: string | null;
  type: TransactionType;
  to_account_id?: string | null;
  amount: number;
  date: string;
  note: string | null;
  merchant_name: string | null;
  is_recurring?: boolean;
  recurring_id?: string | null;
  savings_goal_id?: string | null;
  project_id?: string | null;
  deleted_at?: string | null;
};

export type TransactionChanges = {
  account_id: string;
  to_account_id?: string | null;
  category_id: string | null;
  type: TransactionType;
  amount: number;
  date: string;
  note: string | null;
  merchant_name: string | null;
  is_recurring?: boolean;
  recurring_id?: string | null;
  savings_goal_id?: string | null;
  project_id?: string | null;
  scheduled_event_id?: string | null;
  loan_id?: string | null;
  debt_id?: string | null;
  debt_event_id?: string | null;
  subscription_id?: string | null;
  foreign_amount?: number | null;
  foreign_currency?: "USD" | "CAD" | "EUR" | null;
  exchange_rate?: number | null;
  rate_source?: "api" | "manual" | null;
};

export type NewTransaction = TransactionChanges & {
  id?: string;
  user_id: string;
};
