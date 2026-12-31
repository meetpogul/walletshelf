// Money lent, borrowed or paid back moves a balance, but it is neither earned
// nor spent, so it stays out of income, expense and budget totals.
export function isLending(transaction: { debt_event_id?: string | null }) {
  return Boolean(transaction.debt_event_id);
}

// What moves a balance without being income or spending.
export function isOutsideTotals(transaction: {
  debt_event_id?: string | null;
  is_adjustment?: boolean;
}) {
  return isLending(transaction) || Boolean(transaction.is_adjustment);
}
