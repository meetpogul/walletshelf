// A server that cannot be reached is not the same as a sign-in that ran out.
export const SERVER_UNREACHABLE_MESSAGE =
  "Couldn't reach the server. Check your connection and try again.";

/** How long a screen waits for an answer before saying so. */
export const CLIENT_TIMEOUT_MS = 20_000;

/** The statuses a gateway, or the app itself, sends when a service is down. */
export function isOutageStatus(status: number) {
  return status === 502 || status === 503 || status === 504;
}
