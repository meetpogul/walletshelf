import type { AccountId } from "@/features/accounts/domain/value-objects/account-id";
import type { Money } from "@/shared/domain/value-objects";
import type { NewTransaction } from "@/shared/application/records";
import type { LoanInput, LoanPaymentInput } from "../domain/loan.schema";
import type { Loan } from "../domain/types";

export type LoanRepository = {
  create(input: LoanInput & { userId: string }): Promise<void>;
  update(loanId: string, input: LoanInput): Promise<void>;
  setActive(loanId: string, isActive: boolean): Promise<void>;
};

export type LoanPaymentRepository = {
  getPaymentLoan(loanId: string): Promise<Loan>;
  getAccountBalance(accountId: AccountId): Promise<Money>;
  setAccountBalance(accountId: AccountId, balance: Money): Promise<void>;
  insertTransaction(transaction: NewTransaction): Promise<{ id: string }>;
  softDeleteTransaction(transactionId: string, deletedAt: string): Promise<void>;
  insertPayment(
    loanId: string,
    userId: string,
    input: LoanPaymentInput & {
      transactionId: string;
      outstandingAfter: number;
    },
  ): Promise<void>;
};
