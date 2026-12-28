// Which user is signed in on this browser. Readable by the page so local data
// can be matched to its owner without a network request. Not a credential.
export const DEVICE_USER_COOKIE = "ws-uid";

export const DEVICE_USER_COOKIE_OPTIONS = {
  maxAge: 60 * 60 * 24 * 400,
  path: "/",
  sameSite: "lax",
} as const;

// Signing out with no server to ask: this browser forgets the sign-in itself.
// The sign-in cookies are readable here, or the page could not have used them.
export function forgetSignIn() {
  for (const entry of document.cookie.split("; ")) {
    const name = entry.split("=")[0];
    if (name === DEVICE_USER_COOKIE || /^sb-.+-auth-token/.test(name)) {
      document.cookie = `${name}=; path=/; max-age=0`;
    }
  }
}

export function readDeviceUserId() {
  if (typeof document === "undefined") return null;

  const prefix = `${DEVICE_USER_COOKIE}=`;
  const entry = document.cookie
    .split("; ")
    .find((part) => part.startsWith(prefix));

  return entry ? decodeURIComponent(entry.slice(prefix.length)) : null;
}
