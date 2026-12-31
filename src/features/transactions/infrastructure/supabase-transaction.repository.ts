import { mutationTransactionFromRow } from "./transaction-row.mapper";

import type { createClient } from "@/platform/supabase/server";
import type { TransactionStore } from "../application/ports";
import type {
  NewTransaction,
  TransactionChanges,
  TransactionRecord,
} from "../application/records";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

// Database errors that resending the same change cannot fix: bad data,
// a missing row, or no permission.
const PERMANENT_CODES = /^(22|23|42501|P0001|P0002)/;

export class TransactionWriteError extends Error {
  readonly permanent: boolean;

  constructor(message: string, code: string | undefined) {
    super(message);
    this.name = "TransactionWriteError";
    this.permanent = PERMANENT_CODES.test(code ?? "");
  }
}

export class SupabaseTransactionRepository implements TransactionStore {
  constructor(private readonly supabase: SupabaseClient) {}

  async createTransaction(transaction: NewTransaction) {
    const { data, error } = await this.supabase.rpc("create_transaction", {
      p_id: transaction.id ?? null,
      ...formColumns(transaction),
    });

    if (error) {
      throw new TransactionWriteError(error.message, error.code);
    }

    return { id: String(data) };
  }

  async createAdjustment(adjustment: {
    id: string;
    account_id: string;
    type: "income" | "expense";
    amount: number;
    date: string;
  }) {
    const { error } = await this.supabase.rpc("record_adjustment", {
      p_account_id: adjustment.account_id,
      p_amount: adjustment.amount,
      p_date: adjustment.date,
      p_id: adjustment.id,
      p_type: adjustment.type,
    });

    if (error) {
      throw new TransactionWriteError(error.message, error.code);
    }
  }

  async getTransaction(transactionId: string): Promise<TransactionRecord> {
    const { data, error } = await this.supabase
      .from("transactions")
      .select("*")
      .eq("id", transactionId)
      .single();

    if (error) {
      // PGRST116: no such row for this user.
      throw new TransactionWriteError(
        error.message,
        error.code === "PGRST116" ? "P0002" : error.code,
      );
    }

    return mutationTransactionFromRow(data);
  }

  async updateTransaction(transactionId: string, changes: TransactionChanges) {
    const { error } = await this.supabase.rpc("update_transaction", {
      p_id: transactionId,
      ...formColumns(changes),
    });

    if (error) {
      throw new TransactionWriteError(error.message, error.code);
    }
  }

  async deleteTransaction(transactionId: string) {
    const { error } = await this.supabase.rpc("delete_transaction", {
      p_id: transactionId,
    });

    if (error) {
      throw new TransactionWriteError(error.message, error.code);
    }
  }
}

function formColumns(changes: TransactionChanges) {
  return {
    p_account_id: changes.account_id,
    p_amount: changes.amount,
    p_category_id: changes.category_id,
    p_date: changes.date,
    p_merchant_name: changes.merchant_name,
    p_note: changes.note,
    p_project_id: changes.project_id ?? null,
    p_savings_goal_id: changes.savings_goal_id ?? null,
    p_type: changes.type,
    // Sent only for transfers, so other saves also work before that migration.
    ...(changes.to_account_id
      ? { p_to_account_id: changes.to_account_id }
      : {}),
  };
}
