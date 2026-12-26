import type { TransactionStore } from "../ports";

export class DeleteTransactionUseCase {
  constructor(private readonly store: TransactionStore) {}

  async execute(transactionId: string) {
    await this.store.deleteTransaction(transactionId);
  }
}
