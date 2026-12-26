import { beforeEach, describe, expect, it } from "vitest";
import { CreateLoanUseCase } from "../use-cases/create-loan.use-case";
import { RecordLoanPaymentUseCase } from "../use-cases/record-loan-payment.use-case";
import { SetLoanActiveUseCase } from "../use-cases/set-loan-active.use-case";
import { UpdateLoanUseCase } from "../use-cases/update-loan.use-case";
import type { LoanInput, LoanPaymentInput } from "../../domain/loan.schema";
import type { Loan } from "../../domain/types";
import type {
  LoanPaymentRecord,
  LoanPaymentRepository,
  LoanRepository,
} from "../ports";

class InMemoryLoanRepository implements LoanRepository, LoanPaymentRepository {
  failPayment = false;
  loans = new Map<string, Loan>();
  payments: Array<
    LoanPaymentRecord & { loanId: string; requestId: string | null }
  > = [];

  async create(input: LoanInput & { userId: string }) {
    this.loans.set("loan-1", loanFromInput(input, "loan-1"));
  }
  async update(loanId: string, input: LoanInput) {
    const existing = await this.getPaymentLoan(loanId);
    this.loans.set(loanId, { ...existing, ...loanFromInput(input, loanId) });
  }
  async setActive(loanId: string, isActive: boolean) {
    const existing = await this.getPaymentLoan(loanId);
    this.loans.set(loanId, { ...existing, is_active: isActive });
  }
  async getPaymentLoan(loanId: string) {
    const loan = this.loans.get(loanId);
    if (!loan) {
      throw new Error(`Missing loan ${loanId}`);
    }
    return loan;
  }
  async applyPayment(
    requestId: string | null,
    loanId: string,
    payment: LoanPaymentRecord,
  ) {
    if (this.failPayment) {
      throw new Error("Injected payment failure");
    }
    this.payments.push({ ...payment, loanId, requestId });
  }
}

const loanInput: LoanInput = {
  accountId: "account-1",
  emiAmount: 1000,
  emiDay: 5,
  emiReminderDays: 2,
  endDate: "2027-01-01",
  interestRate: 8,
  interestType: "reducing",
  informalMode: null,
  isActive: true,
  ledgerAction: "manual_approval",
  lenderName: "Bank",
  loanKind: "bank",
  loanType: "personal",
  lowBalanceThreshold: null,
  name: "Personal loan",
  nextEmiDate: "2026-06-05",
  notes: null,
  outstandingAmount: null,
  penaltyAmount: null,
  penaltyType: null,
  principalAmount: 10000,
  startDate: "2026-01-01",
  tenureMonths: 12,
};

const paymentInput: LoanPaymentInput = {
  accountId: "account-1",
  categoryId: null,
  charges: [],
  extraAmount: 0,
  interestAmount: 200,
  note: null,
  paymentDate: "2026-06-05",
  paymentType: "emi",
  prepaymentMode: null,
  principalAmount: 800,
  totalAmount: 1000,
};

describe("loan use cases", () => {
  let repository: InMemoryLoanRepository;

  beforeEach(async () => {
    repository = new InMemoryLoanRepository();
    await new CreateLoanUseCase(repository).execute(loanInput, "user-1");
  });

  it("creates, updates, archives, and resumes loans", async () => {
    expect(repository.loans.get("loan-1")?.outstanding_amount).toBe(10000);
    await new UpdateLoanUseCase(repository).execute("loan-1", {
      ...loanInput,
      name: "Updated loan",
      outstandingAmount: 9000,
    });
    await new SetLoanActiveUseCase(repository).execute("loan-1", false);
    expect(repository.loans.get("loan-1")).toMatchObject({
      is_active: false,
      name: "Updated loan",
      outstanding_amount: 9000,
    });
    await new SetLoanActiveUseCase(repository).execute("loan-1", true);
    expect(repository.loans.get("loan-1")?.is_active).toBe(true);
  });
  async function pay(changes: Partial<LoanPaymentInput> = {}) {
    await new RecordLoanPaymentUseCase(repository).execute("loan-1", {
      ...paymentInput,
      ...changes,
    });

    return repository.payments[0];
  }

  it("works out what one payment changes", async () => {
    expect(await pay({ categoryId: "category-1" })).toMatchObject({
      closeStatus: null,
      expectedMonthsPaid: 0,
      expectedOutstanding: 10000,
      merchantName: "Bank",
      nextEmiDate: "2026-07-05",
      note: "Personal loan payment",
      outstandingAfter: 9200,
      requestId: null,
      totalAmount: 1000,
    });
  });
  it("passes the request id on, so a repeat can be recognised", async () => {
    await new RecordLoanPaymentUseCase(repository).execute(
      "loan-1",
      paymentInput,
      "request-1",
    );
    expect(repository.payments[0]?.requestId).toBe("request-1");
  });
  it("lets a failed payment reach the caller", async () => {
    repository.failPayment = true;
    await expect(pay()).rejects.toThrow("Injected payment failure");
  });
  it("lists principal, interest and charges as splits", async () => {
    const payment = await pay({
      charges: [{ amount: 50, label: "Processing fee" }],
      totalAmount: 1050,
    });
    expect(payment?.splits.map((split) => [split.label, split.amount])).toEqual(
      [
        ["Principal", 800],
        ["Interest", 200],
        ["Processing fee", 50],
      ],
    );
  });
  it.each([
    ["emi", "closed"],
    ["foreclosure", "foreclosed"],
  ] as const)("marks a cleared %s as %s", async (paymentType, closeStatus) => {
    expect(
      await pay({
        interestAmount: 0,
        paymentType,
        principalAmount: 10000,
        totalAmount: 10000,
      }),
    ).toMatchObject({ closeStatus, outstandingAfter: 0 });
  });
  it("lowers the EMI for a reduce_emi prepayment", async () => {
    const payment = await pay({
      extraAmount: 2000,
      prepaymentMode: "reduce_emi",
      totalAmount: 3000,
    });
    expect(payment?.outstandingAfter).toBe(7200);
    expect(payment?.emiAmount).toBeLessThan(1000);
    expect(payment?.tenureMonths).toBe(12);
  });
  it("shortens the tenure for a reduce_tenure prepayment", async () => {
    const payment = await pay({
      extraAmount: 2000,
      prepaymentMode: "reduce_tenure",
      totalAmount: 3000,
    });
    expect(payment?.emiAmount).toBe(1000);
    expect(payment?.tenureMonths).toBeLessThan(12);
  });
  it.each(["reduce_emi", "reduce_tenure"] as const)(
    "keeps the old figures when %s cannot be worked out",
    async (prepaymentMode) => {
      const loan = repository.loans.get("loan-1")!;
      repository.loans.set("loan-1", { ...loan, interest_rate: -1 });
      const payment = await pay({
        extraAmount: 2000,
        prepaymentMode,
        totalAmount: 3000,
      });
      expect(payment).toMatchObject({ emiAmount: 1000, tenureMonths: 12 });
    },
  );
});

function loanFromInput(
  input: LoanInput & { userId?: string },
  id: string,
): Loan {
  return {
    account_id: input.accountId,
    created_at: "created",
    emi_amount: input.emiAmount,
    emi_day: input.emiDay,
    emi_reminder_days: input.emiReminderDays,
    end_date: input.endDate,
    id,
    interest_rate: input.interestRate,
    interest_type: input.interestType,
    is_active: input.isActive,
    lender_name: input.lenderName,
    loan_type: input.loanType,
    low_balance_threshold: input.lowBalanceThreshold,
    months_paid: 0,
    name: input.name,
    next_emi_date: input.nextEmiDate,
    notes: input.notes,
    outstanding_amount: input.outstandingAmount ?? input.principalAmount,
    principal_amount: input.principalAmount,
    start_date: input.startDate,
    tenure_months: input.tenureMonths,
    updated_at: "updated",
    user_id: input.userId ?? "user-1",
  };
}
