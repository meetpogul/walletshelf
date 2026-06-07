import { beforeEach, describe, expect, it, vi } from "vitest";

import { Money } from "@/shared/domain/value-objects";

import {
  createLoanAction,
  recordLoanPaymentAction,
  setLoanActiveAction,
  updateLoanAction,
} from "../actions";

vi.unmock("@/features/loans/server/actions");

vi.mock("@/features/auth/server/session", () => ({
  getSupabaseAndUser: vi.fn().mockResolvedValue({
    supabase: {},
    userId: "user-1",
  }),
}));

vi.mock("@/shared/application/revalidation", () => ({
  revalidateFinancePaths: vi.fn(),
  revalidateLoanDetailPaths: vi.fn(),
}));

const {
  mockCreate,
  mockGetAccountBalance,
  mockGetPaymentLoan,
  mockInsertPayment,
  mockInsertTransactionSplits,
  mockInsertTransaction,
  mockCloseLoan,
  mockSetAccountBalance,
  mockSetActive,
  mockSoftDeleteTransaction,
  mockSoftDeletePaymentByTransaction,
  mockSoftDeletePrepaymentByTransaction,
  mockUpdate,
  mockUpdateLoanPaymentState,
} = vi.hoisted(() => ({
  mockCloseLoan: vi.fn(),
  mockCreate: vi.fn(),
  mockGetAccountBalance: vi.fn(),
  mockGetPaymentLoan: vi.fn(),
  mockInsertPayment: vi.fn(),
  mockInsertTransactionSplits: vi.fn(),
  mockInsertTransaction: vi.fn(),
  mockSetAccountBalance: vi.fn(),
  mockSetActive: vi.fn(),
  mockSoftDeleteTransaction: vi.fn(),
  mockSoftDeletePaymentByTransaction: vi.fn(),
  mockSoftDeletePrepaymentByTransaction: vi.fn(),
  mockUpdate: vi.fn(),
  mockUpdateLoanPaymentState: vi.fn(),
}));

vi.mock("@/features/loans/infrastructure/supabase-loan.repository", () => ({
  SupabaseLoanRepository: class {
    closeLoan = mockCloseLoan;
    create = mockCreate;
    getAccountBalance = mockGetAccountBalance;
    getPaymentLoan = mockGetPaymentLoan;
    insertPayment = mockInsertPayment;
    insertTransactionSplits = mockInsertTransactionSplits;
    insertTransaction = mockInsertTransaction;
    setAccountBalance = mockSetAccountBalance;
    setActive = mockSetActive;
    softDeleteTransaction = mockSoftDeleteTransaction;
    softDeletePaymentByTransaction = mockSoftDeletePaymentByTransaction;
    softDeletePrepaymentByTransaction = mockSoftDeletePrepaymentByTransaction;
    update = mockUpdate;
    updateLoanPaymentState = mockUpdateLoanPaymentState;
  },
}));

const initialState = { ok: false, message: "" };
const validLoanFields = {
  account_id: "account-1",
  emi_amount: "1000",
  emi_day: "5",
  end_date: "2027-01-01",
  interest_rate: "8",
  interest_type: "reducing",
  ledger_action: "manual_approval",
  loan_kind: "bank",
  loan_type: "personal",
  name: "Loan",
  next_emi_date: "2026-06-05",
  principal_amount: "10000",
  start_date: "2026-01-01",
  tenure_months: "12",
};
const validPaymentFields = {
  account_id: "account-1",
  interest_amount: "200",
  payment_date: "2026-06-05",
  payment_type: "emi",
  principal_amount: "800",
  total_amount: "1000",
};

function form(values: Record<string, string>) {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("loan server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates and creates loans", async () => {
    expect(await createLoanAction(initialState, form({}))).toMatchObject({
      ok: false,
    });

    mockCreate.mockResolvedValueOnce(undefined);
    await expect(
      createLoanAction(initialState, form(validLoanFields)),
    ).resolves.toMatchObject({ message: "Loan saved.", ok: true });
  });

  it("handles update missing id, errors, and success", async () => {
    await expect(
      updateLoanAction(initialState, form(validLoanFields)),
    ).resolves.toMatchObject({ message: "Missing loan.", ok: false });

    mockUpdate.mockRejectedValueOnce(new Error("Update failed"));
    await expect(
      updateLoanAction(
        initialState,
        form({ id: "loan-1", ...validLoanFields }),
      ),
    ).resolves.toMatchObject({ message: "Update failed", ok: false });

    mockUpdate.mockResolvedValueOnce(undefined);
    await expect(
      updateLoanAction(
        initialState,
        form({ id: "loan-1", ...validLoanFields }),
      ),
    ).resolves.toMatchObject({ message: "Loan updated.", ok: true });
    const { revalidateLoanDetailPaths } =
      await import("@/shared/application/revalidation");
    expect(revalidateLoanDetailPaths).toHaveBeenCalledWith("loan-1");
  });

  it("toggles active state with safe missing-id no-op", async () => {
    await setLoanActiveAction(form({ isActive: "true" }));
    expect(mockSetActive).not.toHaveBeenCalled();

    await setLoanActiveAction(form({ id: "loan-1", isActive: "false" }));
    expect(mockSetActive).toHaveBeenCalledWith("loan-1", false);
    const { revalidateLoanDetailPaths } =
      await import("@/shared/application/revalidation");
    expect(revalidateLoanDetailPaths).toHaveBeenCalledWith("loan-1");
  });

  it("validates and records payments", async () => {
    await expect(
      recordLoanPaymentAction(initialState, form(validPaymentFields)),
    ).resolves.toMatchObject({ message: "Missing loan.", ok: false });

    mockGetPaymentLoan.mockResolvedValueOnce({
      id: "loan-1",
      emi_amount: 1000,
      interest_rate: 8,
      interest_type: "reducing",
      lender_name: "Bank",
      months_paid: 0,
      name: "Loan",
      next_emi_date: "2026-06-05",
      outstanding_amount: 10000,
      tenure_months: 12,
      user_id: "user-1",
    });
    mockGetAccountBalance.mockResolvedValueOnce(Money.from(5000));
    mockInsertTransaction.mockResolvedValueOnce({ id: "transaction-1" });
    mockSetAccountBalance.mockResolvedValueOnce(undefined);
    mockInsertPayment.mockResolvedValueOnce(undefined);
    mockInsertTransactionSplits.mockResolvedValueOnce(undefined);
    mockUpdateLoanPaymentState.mockResolvedValueOnce(undefined);

    await expect(
      recordLoanPaymentAction(
        initialState,
        form({ loanId: "loan-1", ...validPaymentFields }),
      ),
    ).resolves.toMatchObject({ message: "Payment recorded.", ok: true });
    expect(mockInsertPayment).toHaveBeenCalled();
    const { revalidateLoanDetailPaths } =
      await import("@/shared/application/revalidation");
    expect(revalidateLoanDetailPaths).toHaveBeenCalledWith("loan-1");
  });
});
