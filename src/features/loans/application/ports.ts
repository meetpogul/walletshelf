import type { LoanInput, LoanPaymentInput } from "../domain/loan.schema";
import type { Loan } from "../domain/types";

// What payments move, so an edit only writes these when they were changed.
export const LOAN_MOVING_FIELDS = [
  "outstanding_amount",
  "next_emi_date",
  "emi_amount",
  "tenure_months",
] as const;
export type LoanMovingField = (typeof LOAN_MOVING_FIELDS)[number];

export type LoanRepository = {
  create(input: LoanInput & { userId: string }): Promise<void>;
  update(
    loanId: string,
    input: LoanInput,
    untouched?: readonly LoanMovingField[],
  ): Promise<void>;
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
