export type DebtType = "i_owe" | "they_owe";
export type DebtStatus = "open" | "settled";
export type DebtLifecycleStatus = "active" | "settled" | "archived";
export type DebtEventType =
  | "i_gave"
  | "they_gave"
  | "i_repaid"
  | "they_repaid"
  | "settlement"
  | "interest_accrual"
  | "top_up"
  | "adjustment";

export type Debt = {
  id: string;
  user_id: string;
  account_id?: string | null;
  recurring_rule_id?: string | null;
  person_name: string;
  amount: number;
  type: DebtType;
  note: string | null;
  due_date: string | null;
  opening_date?: string;
  total_given?: number;
  total_received?: number;
  net_balance?: number;
  has_interest?: boolean;
  interest_rate?: number | null;
  interest_mode?: "simple" | "compounding" | null;
  repayment_enabled?: boolean;
  repayment_frequency?: "weekly" | "monthly" | "custom";
  repayment_amount?: number | null;
  repayment_start_date?: string | null;
  repayment_interval_days?: number | null;
  status?: DebtLifecycleStatus;
  is_settled: boolean;
  settled_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
};

export type DebtEvent = {
  id: string;
  debt_id: string;
  user_id: string;
  transaction_id: string | null;
  event_type: DebtEventType;
  amount: number;
  balance_effect: number;
  reduces_side: "given_side" | "received_side" | "net" | null;
  event_date: string;
  notes: string | null;
  created_at: string;
};
