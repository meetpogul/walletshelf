import type {
  NewTransaction,
  TransactionChanges,
  TransactionRecord,
} from "./records";

// Each write changes the transaction and the account balance in one step.
export type TransactionStore = {
  // Sending the same id again changes nothing.
  createTransaction(transaction: NewTransaction): Promise<{ id: string }>;
  getTransaction(transactionId: string): Promise<TransactionRecord>;
  updateTransaction(
    transactionId: string,
    changes: TransactionChanges,
  ): Promise<void>;
  // Deleting twice reverses the balance only once.
  deleteTransaction(transactionId: string): Promise<void>;
};
