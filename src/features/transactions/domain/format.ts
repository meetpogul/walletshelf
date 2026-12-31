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

const weekdayFormatter = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
});

const paiseFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

// Paise only when there are some: "₹313", but "₹312.50".
export function formatCurrency(value: number) {
  const paise = Math.round(value * 100) % 100 !== 0;

  return (paise ? paiseFormatter : currencyFormatter).format(value);
}

export function formatCompactCurrency(value: number) {
  return compactCurrencyFormatter.format(value);
}

// Fixed names: some locales write "Sept".
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

// For dates that are only read: "2026-12-06" (or a timestamp) as "06 Dec 2026".
// Fields that take a date use DD-MM-YYYY instead.
export function formatDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-");

  return day ? `${day} ${MONTHS[Number(month) - 1]} ${year}` : value;
}

export function formatTransactionGroupDate(value: string) {
  if (value === todayInputValue()) return "Today";
  if (value === yesterdayInputValue()) return "Yesterday";

  return `${weekdayFormatter.format(new Date(`${value}T00:00:00`))}, ${formatDate(value)}`;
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
