export const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export const compactCurrencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
});

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const weekdayFormatter = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

export function formatCurrency(value: number) {
  return currencyFormatter.format(value);
}

export function formatCompactCurrency(value: number) {
  return compactCurrencyFormatter.format(value);
}

export function formatDate(value: string) {
  return dateFormatter.format(new Date(`${value}T00:00:00`));
}

export function formatTransactionGroupDate(value: string) {
  if (value === todayInputValue()) return "Today";
  if (value === yesterdayInputValue()) return "Yesterday";

  return weekdayFormatter.format(new Date(`${value}T00:00:00`));
}

// The calendar day where the user is. (toISOString gives the day in UTC, which
// in India is still "yesterday" until 05:30.)
export function localDateKey(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

export function todayInputValue() {
  return localDateKey();
}

export function yesterdayInputValue() {
  const date = new Date();
  date.setDate(date.getDate() - 1);

  return localDateKey(date);
}
