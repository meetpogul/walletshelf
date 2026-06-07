import type { EmiReminderRow } from "../domain/types";

export function mapEmiReminderRow(
  row: Record<string, unknown>,
): EmiReminderRow {
  return {
    days_until_emi: Number(row.days_until_emi ?? 0),
    emi_amount: Number(row.emi_amount ?? 0),
    insufficient_balance: Boolean(row.insufficient_balance),
    lender_name: row.lender_name ? String(row.lender_name) : null,
    loan_id: row.loan_id ? String(row.loan_id) : null,
    loan_name: row.loan_name ? String(row.loan_name) : null,
    low_balance_warning: Boolean(row.low_balance_warning),
    next_emi_date: row.next_emi_date ? String(row.next_emi_date) : null,
  };
}
