// Money coming in or going out; a transfer moves it between your own accounts.
export type EntryType = "expense" | "income";
export type TransactionType = EntryType | "transfer";

// DashboardSummary has moved to features/dashboard/domain/types.ts.
// Re-exported here for backward compatibility.
export type { DashboardSummary } from "@/features/dashboard/domain/types";

export type Transaction = {
  id: string;
  user_id: string;
  account_id: string;
  category_id: string | null;
  type: TransactionType;
  // Set only for a transfer: the account the money goes to.
  to_account_id?: string | null;
  amount: number;
  note: string | null;
  merchant_name: string | null;
  date: string;
  syncPending?: boolean;
  // The destination of a transfer, filled in on the device for display.
  to_accounts?: { name: string } | null;
  time: string | null;
  payment_method: string | null;
  is_recurring?: boolean;
  recurring_id?: string | null;
  savings_goal_id?: string | null;
  project_id?: string | null;
  // Set on an entry made by lending, borrowing or paying back.
  debt_event_id?: string | null;
  // Set on a loan instalment or prepayment.
  loan_id?: string | null;
  // A correction to match the bank, not money anyone earned or spent.
  is_adjustment?: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  accounts?: Pick<
    { id: string; name: string; type: string },
    "id" | "name" | "type"
  > | null;
  categories?: Pick<
    {
      id: string;
      name: string;
      icon: string | null;
      type: string;
      color: string | null;
    },
    "id" | "name" | "icon" | "type" | "color"
  > | null;
};
