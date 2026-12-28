import { SERVER_UNREACHABLE_MESSAGE } from "./outage";

// Database and framework errors, said in words that tell the person what
// happened and what to do. Messages written for people pass through unchanged.
const RULES: Array<[RegExp, string]> = [
  [/rate limit/i, "Too many attempts. Wait a few minutes, then try again."],
  [
    /error sending|email address not authorized/i,
    "We couldn't send the email just now. Try again later.",
  ],
  [/deleted_elsewhere/, "This was deleted on another device."],
  [/newer_edit/, "This was just changed on another device. Please try again."],
  [
    /duplicate key|already exists/i,
    "You already have one with these details. Change the name and try again.",
  ],
  [
    /foreign key/i,
    "Something this entry uses no longer exists. Refresh the page and try again.",
  ],
  [
    /row-level security|permission denied|authentication required|jwt|not authenticated/i,
    "Your sign-in has expired. Sign in again, then retry.",
  ],
  [
    /failed to fetch|fetch failed|network ?error|ECONN|timed? ?out/i,
    SERVER_UNREACHABLE_MESSAGE,
  ],
  [
    /multiple \(or no\) rows|no rows returned/i,
    "This item no longer exists. Refresh the page.",
  ],
  [
    /violates (check|not-null)|invalid input|out of range|numeric field overflow/i,
    "One of the values isn't allowed. Check the amounts and dates, then try again.",
  ],
  [
    /relation "|column "|does not exist|schema cache|syntax error|PGRST|Server Components render|Cannot read propert|is not a function/i,
    "That didn't work because of a problem on our side. Try again in a moment.",
  ],
];

export function friendlyMessage(message: string): string {
  return RULES.find(([pattern]) => pattern.test(message))?.[1] ?? message;
}
