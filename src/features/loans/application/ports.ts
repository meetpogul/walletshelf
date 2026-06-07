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
  softDeleteTransaction(
    transactionId: string,
    deletedAt: string,
  ): Promise<void>;
  insertPayment(
    loanId: string,
    userId: string,
    input: LoanPaymentInput & {
      transactionId: string;
      outstandingAfter: number;
    },
  ): Promise<void>;
  insertTransactionSplits(
    transactionId: string,
    splits: Array<{
      amount: number;
      categoryId: string | null;
      label: string;
    }>,
  ): Promise<void>;
  insertPrepayment(input: {
    amount: number;
    loanId: string;
    mode: "reduce_emi" | "reduce_tenure";
    notes: string | null;
    paymentDate: string;
    transactionId: string;
  }): Promise<void>;
  updateLoanPaymentState(
    loanId: string,
    state: {
      emiAmount: number;
      monthsPaid: number;
      nextEmiDate: string;
      outstandingAmount: number;
      tenureMonths: number;
    },
  ): Promise<void>;
  softDeletePrepaymentByTransaction(
    transactionId: string,
    deletedAt: string,
  ): Promise<void>;
  softDeletePaymentByTransaction(
    transactionId: string,
    deletedAt: string,
  ): Promise<void>;
  closeLoan(
    loanId: string,
    status: "closed" | "foreclosed",
    closedAt: string,
  ): Promise<void>;
};
