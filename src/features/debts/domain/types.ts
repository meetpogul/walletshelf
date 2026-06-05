export type DebtType = "i_owe" | "they_owe";
export type DebtStatus = "open" | "settled";

export type Debt = {
  id: string;
  user_id: string;
  person_name: string;
  amount: number;
  type: DebtType;
  note: string | null;
  due_date: string | null;
  is_settled: boolean;
  settled_at: string | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
};
