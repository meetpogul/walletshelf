import type { LoanInput, LoanPaymentInput } from "../domain/loan.schema";
import type { Loan } from "../domain/types";

export type LoanRepository = {
  create(input: LoanInput & { userId: string }): Promise<void>;
  update(loanId: string, input: LoanInput): Promise<void>;
  setActive(loanId: string, isActive: boolean): Promise<void>;
};

// Everything one payment changes, worked out here and applied in one go.
export type LoanPaymentRecord = LoanPaymentInput & {
  closeStatus: "closed" | "foreclosed" | null;
  emiAmount: number;
  // The figures this was worked out from; the database refuses stale ones.
  expectedMonthsPaid: number;
  expectedOutstanding: number;
  merchantName: string | null;
  nextEmiDate: string;
  outstandingAfter: number;
  splits: Array<{ amount: number; categoryId: string | null; label: string }>;
  tenureMonths: number;
};

export type LoanPaymentRepository = {
  getPaymentLoan(loanId: string): Promise<Loan>;
  applyPayment(
    requestId: string | null,
    loanId: string,
    payment: LoanPaymentRecord,
  ): Promise<void>;
};
