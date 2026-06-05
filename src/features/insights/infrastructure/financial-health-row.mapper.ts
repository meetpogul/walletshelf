import { buildFinancialHealthScore } from "../domain/metrics";

import type { FinancialHealthScore, HealthScoreRow } from "../domain/types";

export function mapFinancialHealthRow(
  row: HealthScoreRow | null,
): FinancialHealthScore {
  return buildFinancialHealthScore({
    budgetScore: numberFromRow(row?.budget_score),
    debtScore: numberFromRow(row?.debt_score),
    emergencyFundScore: numberFromRow(row?.emergency_fund_score),
    monthlyExpense: numberFromRow(row?.monthly_expense),
    monthlyIncome: numberFromRow(row?.monthly_income),
    savingsRateScore: numberFromRow(row?.savings_rate_score),
    totalMonthlyEmi: numberFromRow(row?.total_monthly_emi),
    totalSaved: numberFromRow(row?.total_saved),
    totalScore: numberFromRow(row?.total_score),
    userId: row?.user_id ?? null,
  });
}

function numberFromRow(value: number | string | null | undefined) {
  return Number(value ?? 0);
}
