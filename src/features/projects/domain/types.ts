import type { Transaction } from "@/features/transactions/domain/types";

export type ProjectStatus = "active" | "archived";

export type Project = {
  id: string;
  user_id: string;
  name: string;
  icon: string | null;
  color: string | null;
  budget: number | null;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
};

export type ProjectSpendSummary = {
  spent: number;
  remaining: number | null;
  percentUsed: number | null;
  displayPercent: number | null;
  status: ProjectStatus;
};

export type ProjectWithSummary = Project & {
  summary: ProjectSpendSummary;
};

export type ProjectDetail = ProjectWithSummary & {
  // Only the saved summary so far; the history is still on the server.
  partial?: boolean;
  transactions: Transaction[];
};
