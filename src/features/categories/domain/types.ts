import type { EntryType } from "@/features/transactions/domain/types";

export type CategoryType = EntryType | "both";

export type Category = {
  id: string;
  user_id: string | null;
  name: string;
  icon: string | null;
  color: string | null;
  type: CategoryType;
  is_default: boolean;
  created_at: string;
  updated_at?: string;
  deleted_at: string | null;
};
