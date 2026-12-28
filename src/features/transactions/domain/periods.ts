import { toIso } from "@/lib/date-text";

// The ready-made date ranges of the transaction list.
export const PERIODS = [
  { key: "today", label: "Today" },
  { key: "week", label: "This week" },
  { key: "month", label: "This month" },
  { key: "last-month", label: "Last month" },
] as const;

export type PeriodKey = (typeof PERIODS)[number]["key"];

export function periodRange(key: PeriodKey, today = new Date()) {
  const year = today.getFullYear();
  const month = today.getMonth();
  const day = today.getDate();
  // The week starts on Monday.
  const monday = day - ((today.getDay() + 6) % 7);
  const [first, last] = {
    today: [today, today],
    week: [new Date(year, month, monday), new Date(year, month, monday + 6)],
    month: [new Date(year, month, 1), new Date(year, month + 1, 0)],
    "last-month": [new Date(year, month - 1, 1), new Date(year, month, 0)],
  }[key];

  return { from: toIso(first), to: toIso(last) };
}

// Which ready-made range the two dates are, if any.
export function periodOf(from?: string, to?: string, today = new Date()) {
  if (!from && !to) return "all";

  return (
    PERIODS.find(({ key }) => {
      const range = periodRange(key, today);

      return range.from === from && range.to === to;
    })?.key ?? "custom"
  );
}
