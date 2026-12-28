import type { ErrorEvent } from "@sentry/nextjs";

// What an error report may carry. This is a money app: a report says what
// broke and where, never who it happened to or what they had entered.

export const sentryDsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

/** A sign-in that ran out, and redirects, are not faults. */
const EXPECTED = [/Invalid Refresh Token/i, /NEXT_REDIRECT/];

const HIDDEN = "[hidden]";

const RULES: Array<[RegExp, string]> = [
  [/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, HIDDEN],
  [
    /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
    HIDDEN,
  ],
  // Database messages quote the clashing values: Key (name)=(Cash).
  [/=\([^)]*\)/g, `=(${HIDDEN})`],
  // Quoted text may be something typed; table and rule names stay.
  [/"(?![a-z_]+")[^"]*"/g, `"${HIDDEN}"`],
  [/\?[^\s"')]+/g, `?${HIDDEN}`],
  // Amounts and account numbers. Three digits stay, for status codes.
  [/\d+\.\d+|\d{4,}|\d{1,3}(,\d{2,3})+/g, HIDDEN],
];

export function scrubText(text: string) {
  return RULES.reduce((out, [pattern, to]) => out.replace(pattern, to), text);
}

/** Removes everything a report could carry about a person. */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  delete event.user;
  delete event.extra;
  delete event.breadcrumbs;
  delete event.server_name;

  if (event.request) {
    const { method, url } = event.request;
    event.request = { method, url: url?.split(/[?#]/)[0] };
  }

  if (event.message) event.message = scrubText(event.message);
  if (event.logentry) {
    event.logentry = {
      message: scrubText(String(event.logentry.message ?? "")),
    };
  }
  for (const item of event.exception?.values ?? []) {
    if (item.value) item.value = scrubText(item.value);
    // Local variables hold the data being worked on.
    for (const frame of item.stacktrace?.frames ?? []) delete frame.vars;
  }

  return event;
}

export const sentryOptions = {
  dsn: sentryDsn,
  beforeSend: scrubEvent,
  // Everything here is collected unless it is switched off.
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
  },
  // The trail of clicks and requests before an error holds names and amounts.
  maxBreadcrumbs: 0,
  ignoreErrors: EXPECTED,
};
