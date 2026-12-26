import type { Account } from "@/features/accounts/domain/types";
import type { Category } from "@/features/categories/domain/types";

export type LoanType =
  | "home"
  | "car"
  | "personal"
  | "education"
  | "business"
  | "gold"
  | "other";

export type InterestType = "reducing" | "flat";

export type LoanPaymentType =
  | "emi"
  | "interest_only"
  | "extra"
  | "partial"
  | "foreclosure";

export type LoanStatus = "active" | "closed";
export type LoanLifecycleStatus = LoanStatus | "foreclosed";
export type LoanKind = "bank" | "informal";
export type InformalLoanMode =
  | "no_interest"
  | "flat_interest"
  | "interest_only"
  | "reducing_balance";
export type LoanPenaltyType = "flat_fee" | "compounding";

export type Loan = {
  id: string;
  user_id: string;
  account_id: string | null;
  recurring_rule_id?: string | null;
  name: string;
  lender_name: string | null;
  loan_type: LoanType;
  loan_kind?: LoanKind;
  informal_mode?: InformalLoanMode | null;
  principal_amount: number;
  outstanding_amount: number;
  interest_rate: number;
  interest_type: InterestType;
  emi_amount: number;
  emi_day: number;
  emi_reminder_days: number;
  low_balance_threshold: number | null;
  tenure_months: number;
  months_paid: number;
  start_date: string;
  end_date: string;
  next_emi_date: string;
  first_emi_date?: string;
  ledger_action?: "manual_approval" | "auto_post";
  penalty_type?: LoanPenaltyType | null;
  penalty_amount?: number | null;
  status?: LoanLifecycleStatus;
  closed_at?: string | null;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
};

export type LoanAnalytics = Loan & {
  months_remaining: number;
  total_payable: number;
  total_interest: number;
  total_paid_so_far: number;
  principal_paid: number;
  interest_paid: number;
  extra_paid: number;
  estimated_months_to_finish: number | null;
  projected_finish_date: string | null;
  percent_paid: number;
  low_balance_alert: boolean;
  linked_account_balance: number | null;
  accounts?: Pick<Account, "id" | "name" | "type" | "balance"> | null;
};

export type LoanProgress = {
  paidAmount: number;
  remainingAmount: number;
  percent: number;
  displayPercent: number;
  status: LoanStatus;
};

export type LoanPayment = {
  id: string;
  loan_id: string;
  user_id: string;
  transaction_id: string | null;
  payment_type: LoanPaymentType;
  payment_date: string;
  total_amount: number;
  principal_amount: number;
  interest_amount: number;
  extra_amount: number;
  outstanding_after: number;
  note: string | null;
  created_at: string;
  updated_at?: string;
  deleted_at?: string | null;
};

export type LoanRateHistory = {
  id: string;
  loan_id: string;
  old_rate: number;
  new_rate: number;
  old_emi: number | null;
  new_emi: number | null;
  changed_at: string;
  notes: string | null;
  created_at: string;
};

export type LoanDetail = LoanAnalytics & {
  // Only the saved summary so far; the history is still on the server.
  partial?: boolean;
  payments: LoanPayment[];
  progress: LoanProgress;
  rate_history?: LoanRateHistory[];
};

export type LoanPaymentAccount = Pick<
  Account,
  "id" | "name" | "type" | "balance"
>;
export type LoanPaymentCategory = Pick<Category, "id" | "name" | "type">;
