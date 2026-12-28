import type { DefaultValues } from "react-hook-form";
import { todayInputValue } from "@/features/transactions/domain/format";

import type { Account } from "@/features/accounts/domain/types";
import type { Debt } from "@/features/debts/domain/types";

import type { DebtFormValues } from "@/features/debts/domain/debt.schema";

export function debtFormDefaults(
  debt: Debt | undefined,
  accounts: Account[],
): DefaultValues<DebtFormValues> {
  return {
    account_id:
      debt?.account_id ??
      accounts.find((account) => account.is_default)?.id ??
      accounts[0]?.id ??
      "",
    amount: debt ? String(Math.abs(debt.net_balance || debt.amount)) : "",
    due_date: debt?.due_date ?? "",
    has_interest: debt?.has_interest ?? false,
    interest_mode: debt?.interest_mode ?? "simple",
    interest_rate: debt?.interest_rate ? String(debt.interest_rate) : "",
    is_settled: debt?.is_settled ?? false,
    note: debt?.note ?? "",
    opening_date: debt?.opening_date ?? todayInputValue(),
    person_name: debt?.person_name ?? "",
    repayment_amount: debt?.repayment_amount
      ? String(debt.repayment_amount)
      : "",
    repayment_enabled: debt?.repayment_enabled ?? false,
    repayment_frequency: debt?.repayment_frequency ?? "monthly",
    repayment_interval_days: debt?.repayment_interval_days
      ? String(debt.repayment_interval_days)
      : "",
    repayment_start_date: debt?.repayment_start_date ?? "",
    type: debt?.type ?? "they_owe",
  };
}
