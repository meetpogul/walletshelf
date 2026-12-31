// Text for date fields. A person types DD-MM-YYYY; the app keeps YYYY-MM-DD.

export function toTyped(iso: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);

  return match ? `${match[3]}-${match[2]}-${match[1]}` : "";
}

// The date as YYYY-MM-DD, or null when the text is not a real day. A pasted
// YYYY-MM-DD is taken too.
export function parseTyped(text: string) {
  const value = text.trim();
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(value);
  const typed =
    /^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4})$/.exec(value) ??
    /^(\d{2})(\d{2})(\d{4})$/.exec(value);
  const parts = iso
    ? [iso[1], iso[2], iso[3]]
    : typed
      ? [typed[3], typed[2], typed[1]]
      : null;
  if (!parts) return null;

  const [year, month, day] = parts.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const real =
    year >= 1900 &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;

  return real ? date.toISOString().slice(0, 10) : null;
}

// Adds the dashes while digits are typed on a number pad.
export function maskTyped(next: string, previous: string) {
  if (next.length <= previous.length) return next;

  // A separator typed where a dash was just added is that same dash.
  const single = next.replace(/-[-/. ]/g, "-");
  if (!/^[\d-]*$/.test(single) || /^\d{4}/.test(single)) return single;
  if (/^\d{2}$/.test(single) || /^\d{2}-\d{2}$/.test(single))
    return `${single}-`;

  return single;
}

// Between a calendar day where the user is and its YYYY-MM-DD.
export function toIso(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}

export function fromIso(iso: string) {
  const [year, month, day] = iso.slice(0, 10).split("-").map(Number);

  return new Date(year, month - 1, day);
}
