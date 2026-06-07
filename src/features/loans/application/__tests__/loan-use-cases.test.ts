import { beforeEach, describe, expect, it } from "vitest";
import { Money } from "@/shared/domain/value-objects";
import { CreateLoanUseCase } from "../use-cases/create-loan.use-case";
import { RecordLoanPaymentUseCase } from "../use-cases/record-loan-payment.use-case";
import { SetLoanActiveUseCase } from "../use-cases/set-loan-active.use-case";
import { UpdateLoanUseCase } from "../use-cases/update-loan.use-case";
import type { AccountId } from "@/features/accounts/domain/value-objects/account-id";
import type { LoanInput, LoanPaymentInput } from "../../domain/loan.schema";
import type { Loan } from "../../domain/types";
import type { LoanRepository, LoanPaymentRepository } from "../ports";
import type { NewTransaction } from "@/shared/application/records";

class InMemoryLoanRepository implements LoanRepository, LoanPaymentRepository {
  accounts = new Map<string, Money>([["account-1", Money.from(10000)]]);
  failBalance = false;
  failPayment = false;
  failCloseLoan = false;
  failOnUpdateLoanPaymentState = false;
  failTransactionSplits = false;
  prepaymentSoftDeleted = false;
  loans = new Map<string, Loan>();
  payments: Array<Record<string, unknown>> = [];
  transactions = new Map<
    string,
    NewTransaction & { deleted_at: string | null }
  >();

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
  async getAccountBalance(accountId: AccountId) {
    const balance = this.accounts.get(accountId.value);
    if (!balance) {
      throw new Error(`Missing account ${accountId.value}`);
    }
    return balance;
  }
  async setAccountBalance(accountId: AccountId, balance: Money) {
    if (this.failBalance) {
      throw new Error("Injected balance failure");
    }
    this.accounts.set(accountId.value, balance);
  }
  async insertTransaction(transaction: NewTransaction) {
    const id = `transaction-${this.transactions.size + 1}`;
    this.transactions.set(id, { ...transaction, deleted_at: null });
    return { id };
  }
  async softDeleteTransaction(transactionId: string, deletedAt: string) {
    const existing = this.transactions.get(transactionId);
    if (existing) {
      this.transactions.set(transactionId, {
        ...existing,
        deleted_at: deletedAt,
      });
    }
  }
  async insertPayment(
    loanId: string,
    userId: string,
    input: LoanPaymentInput & {
      transactionId: string;
      outstandingAfter: number;
    },
  ) {
    if (this.failPayment) {
      throw new Error("Injected payment failure");
    }
    this.payments.push({ loanId, userId, ...input });
  }
  async insertTransactionSplits() {
    if (this.failTransactionSplits) {
      throw new Error("Injected transaction splits failure");
    }
  }
  async insertPrepayment() {}
  async updateLoanPaymentState(
    loanId: string,
    state: {
      emiAmount: number;
      monthsPaid: number;
      nextEmiDate: string;
      outstandingAmount: number;
      tenureMonths: number;
    },
  ) {
    if (this.failOnUpdateLoanPaymentState) {
      throw new Error("Injected updateLoanPaymentState failure");
    }
    const loan = await this.getPaymentLoan(loanId);
    this.loans.set(loanId, {
      ...loan,
      emi_amount: state.emiAmount,
      months_paid: state.monthsPaid,
      next_emi_date: state.nextEmiDate,
      outstanding_amount: state.outstandingAmount,
      tenure_months: state.tenureMonths,
    });
  }
  async softDeletePrepaymentByTransaction() {
    this.prepaymentSoftDeleted = true;
  }
  async softDeletePaymentByTransaction(
    transactionId: string,
    deletedAt: string,
  ) {
    const payment = this.payments.find(
      (row) => row.transactionId === transactionId,
    );
    if (payment) {
      payment.deletedAt = deletedAt;
    }
  }
  async closeLoan(
    loanId: string,
    status: "closed" | "foreclosed",
    closedAt: string,
  ) {
    if (this.failCloseLoan) {
      throw new Error("Injected closeLoan failure");
    }
    const loan = await this.getPaymentLoan(loanId);
    this.loans.set(loanId, {
      ...loan,
      closed_at: closedAt,
      is_active: false,
      status,
    });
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
  it("records a linked payment transaction and debits the account", async () => {
    await new RecordLoanPaymentUseCase(repository).execute(
      "loan-1",
      paymentInput,
    );
    expect(repository.accounts.get("account-1")?.amount).toBe(9000);
    expect(repository.transactions.get("transaction-1")).toMatchObject({
      amount: 1000,
      type: "expense",
    });
    expect(repository.payments[0]).toMatchObject({
      outstandingAfter: 9200,
      transactionId: "transaction-1",
    });
  });
  it("soft-deletes transaction when balance update fails", async () => {
    repository.failBalance = true;
    await expect(
      new RecordLoanPaymentUseCase(repository).execute("loan-1", paymentInput),
    ).rejects.toThrow("Injected balance failure");
    expect(repository.accounts.get("account-1")?.amount).toBe(10000);
    expect(repository.transactions.get("transaction-1")?.deleted_at).toEqual(
      expect.any(String),
    );
  });
  it("restores balance and soft-deletes transaction when payment insert fails", async () => {
    repository.failPayment = true;
    await expect(
      new RecordLoanPaymentUseCase(repository).execute("loan-1", paymentInput),
    ).rejects.toThrow("Injected payment failure");
    expect(repository.accounts.get("account-1")?.amount).toBe(10000);
    expect(repository.transactions.get("transaction-1")?.deleted_at).toEqual(
      expect.any(String),
    );
  });
  it("records payment with category ID", async () => {
    await new RecordLoanPaymentUseCase(repository).execute("loan-1", {
      ...paymentInput,
      categoryId: "category-1",
    });
    expect(repository.transactions.get("transaction-1")?.category_id).toBe(
      "category-1",
    );
  });
  it("rolls back loan state when closeLoan fails after payment processing", async () => {
    repository.failCloseLoan = true;
    const originalLoan = repository.loans.get("loan-1")!;
    await expect(
      new RecordLoanPaymentUseCase(repository).execute("loan-1", {
        ...paymentInput,
        paymentType: "foreclosure",
        principalAmount: 10000,
        interestAmount: 0,
        totalAmount: 10000,
      }),
    ).rejects.toThrow("Injected closeLoan failure");
    const restoredLoan = repository.loans.get("loan-1")!;
    expect(restoredLoan.emi_amount).toBe(originalLoan.emi_amount);
    expect(restoredLoan.months_paid).toBe(originalLoan.months_paid);
    expect(restoredLoan.next_emi_date).toBe(originalLoan.next_emi_date);
    expect(restoredLoan.outstanding_amount).toBe(
      originalLoan.outstanding_amount,
    );
    expect(restoredLoan.tenure_months).toBe(originalLoan.tenure_months);
    expect(repository.accounts.get("account-1")?.amount).toBe(10000);
    expect(repository.transactions.get("transaction-1")?.deleted_at).toEqual(
      expect.any(String),
    );
    expect(repository.payments[0]?.deletedAt).toEqual(expect.any(String));
  });
  it("rolls back prepayment when subsequent steps fail", async () => {
    repository.failOnUpdateLoanPaymentState = true;
    await expect(
      new RecordLoanPaymentUseCase(repository).execute("loan-1", {
        ...paymentInput,
        prepaymentMode: "reduce_emi",
      }),
    ).rejects.toThrow("Injected updateLoanPaymentState failure");
    expect(repository.prepaymentSoftDeleted).toBe(true);
    expect(repository.accounts.get("account-1")?.amount).toBe(10000);
    expect(repository.transactions.get("transaction-1")?.deleted_at).toEqual(
      expect.any(String),
    );
    expect(repository.payments[0]?.deletedAt).toEqual(expect.any(String));
  });
  it("rolls back payment when transaction splits fail after payment insert", async () => {
    repository.failTransactionSplits = true;
    await expect(
      new RecordLoanPaymentUseCase(repository).execute("loan-1", paymentInput),
    ).rejects.toThrow("Injected transaction splits failure");
    expect(repository.accounts.get("account-1")?.amount).toBe(10000);
    expect(repository.transactions.get("transaction-1")?.deleted_at).toEqual(
      expect.any(String),
    );
    expect(repository.payments[0]?.deletedAt).toEqual(expect.any(String));
  });
  it("records payment with charges to cover map callback", async () => {
    await new RecordLoanPaymentUseCase(repository).execute("loan-1", {
      ...paymentInput,
      charges: [{ amount: 50, label: "Processing fee" }],
      totalAmount: 1050,
    });
    expect(repository.accounts.get("account-1")?.amount).toBe(8950);
  });
  it("records a prepayment with reduce_emi mode", async () => {
    await new RecordLoanPaymentUseCase(repository).execute("loan-1", {
      ...paymentInput,
      prepaymentMode: "reduce_emi",
      extraAmount: 2000,
      totalAmount: 3000,
    });
    expect(repository.accounts.get("account-1")?.amount).toBe(7000);
    expect(repository.transactions.get("transaction-1")?.amount).toBe(3000);
  });
  it("records a prepayment with reduce_tenure mode", async () => {
    await new RecordLoanPaymentUseCase(repository).execute("loan-1", {
      ...paymentInput,
      prepaymentMode: "reduce_tenure",
      extraAmount: 2000,
      totalAmount: 3000,
    });
    expect(repository.accounts.get("account-1")?.amount).toBe(7000);
    expect(repository.transactions.get("transaction-1")?.amount).toBe(3000);
  });
  it("closes loan with closed status when payment clears outstanding balance", async () => {
    await new RecordLoanPaymentUseCase(repository).execute("loan-1", {
      ...paymentInput,
      paymentType: "emi",
      principalAmount: 10000,
      interestAmount: 0,
      totalAmount: 10000,
      prepaymentMode: null,
    });
    expect(repository.accounts.get("account-1")?.amount).toBe(0);
    expect(repository.loans.get("loan-1")?.status).toBe("closed");
  });
  it("falls back to loan.emi_amount when calculateLoanEmi returns null with reduce_emi", async () => {
    const loan = repository.loans.get("loan-1")!;
    repository.loans.set("loan-1", { ...loan, interest_rate: -1 });
    await new RecordLoanPaymentUseCase(repository).execute("loan-1", {
      ...paymentInput,
      prepaymentMode: "reduce_emi",
      extraAmount: 2000,
      totalAmount: 3000,
    });
    expect(repository.accounts.get("account-1")?.amount).toBe(7000);
    expect(repository.loans.get("loan-1")?.emi_amount).toBe(1000);
  });
  it("falls back to remainingMonths when calculateRemainingLoanMonths returns null with reduce_tenure", async () => {
    const loan = repository.loans.get("loan-1")!;
    repository.loans.set("loan-1", { ...loan, interest_rate: -1 });
    await new RecordLoanPaymentUseCase(repository).execute("loan-1", {
      ...paymentInput,
      prepaymentMode: "reduce_tenure",
      extraAmount: 2000,
      totalAmount: 3000,
    });
    expect(repository.accounts.get("account-1")?.amount).toBe(7000);
    expect(repository.loans.get("loan-1")?.tenure_months).toBe(12);
  });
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
