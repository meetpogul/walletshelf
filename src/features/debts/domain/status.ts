import type { Debt, DebtStatus } from "./types";

export function getDebtStatus(debt: Pick<Debt, "is_settled">): DebtStatus {
  return debt.is_settled ? "settled" : "open";
}

export function settledTimestamp(isSettled: boolean, now = new Date()) {
  return isSettled ? now.toISOString() : null;
}
