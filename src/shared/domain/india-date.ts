const INDIA = new Intl.DateTimeFormat("en-CA", {
  day: "2-digit",
  month: "2-digit",
  timeZone: "Asia/Kolkata",
  year: "numeric",
});

// The app's dates are Indian dates. The server's clock is UTC, which is still
// "yesterday" until 05:30 in India.
export function indiaDateKey(date = new Date()) {
  return INDIA.format(date);
}
