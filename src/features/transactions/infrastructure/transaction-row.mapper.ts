import type {
  NewTransaction,
  TransactionChanges,
  TransactionRecord,
} from "../application/records";

export function mutationTransactionFromRow(
  row: Record<string, unknown>,
): TransactionRecord {
  return {
    account_id: String(row.account_id),
    amount: Number(row.amount ?? 0),
    category_id: row.category_id ? String(row.category_id) : null,
    date: String(row.date),
    deleted_at: row.deleted_at ? String(row.deleted_at) : null,
    id: String(row.id),
    is_recurring: Boolean(row.is_recurring ?? false),
    merchant_name: row.merchant_name ? String(row.merchant_name) : null,
    note: row.note ? String(row.note) : null,
    recurring_id: row.recurring_id ? String(row.recurring_id) : null,
    savings_goal_id: row.savings_goal_id ? String(row.savings_goal_id) : null,
    project_id: row.project_id ? String(row.project_id) : null,
    type:
      row.type === "income" || row.type === "transfer" ? row.type : "expense",
    ...(row.to_account_id ? { to_account_id: String(row.to_account_id) } : {}),
  };
}

export function rowFromTransactionChanges(changes: TransactionChanges) {
  return {
    account_id: changes.account_id,
    amount: changes.amount,
    category_id: changes.category_id,
    date: changes.date,
    merchant_name: changes.merchant_name,
    note: changes.note,
    type: changes.type,
    ...("to_account_id" in changes
      ? { to_account_id: changes.to_account_id ?? null }
      : {}),
    ...("is_recurring" in changes
      ? { is_recurring: changes.is_recurring ?? false }
      : {}),
    ...("recurring_id" in changes
      ? { recurring_id: changes.recurring_id ?? null }
      : {}),
    ...("savings_goal_id" in changes
      ? { savings_goal_id: changes.savings_goal_id ?? null }
      : {}),
    ...("project_id" in changes
      ? { project_id: changes.project_id ?? null }
      : {}),
    ...("scheduled_event_id" in changes
      ? { scheduled_event_id: changes.scheduled_event_id ?? null }
      : {}),
    ...("loan_id" in changes ? { loan_id: changes.loan_id ?? null } : {}),
    ...("debt_id" in changes ? { debt_id: changes.debt_id ?? null } : {}),
    ...("debt_event_id" in changes
      ? { debt_event_id: changes.debt_event_id ?? null }
      : {}),
    ...("subscription_id" in changes
      ? { subscription_id: changes.subscription_id ?? null }
      : {}),
    ...("foreign_amount" in changes
      ? { foreign_amount: changes.foreign_amount ?? null }
      : {}),
    ...("foreign_currency" in changes
      ? { foreign_currency: changes.foreign_currency ?? null }
      : {}),
    ...("exchange_rate" in changes
      ? { exchange_rate: changes.exchange_rate ?? null }
      : {}),
    ...("rate_source" in changes
      ? { rate_source: changes.rate_source ?? null }
      : {}),
  };
}

export function rowFromNewTransaction(transaction: NewTransaction) {
  return {
    ...rowFromTransactionChanges(transaction),
    ...(transaction.id ? { id: transaction.id } : {}),
    user_id: transaction.user_id,
  };
}
