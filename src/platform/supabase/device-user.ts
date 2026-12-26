// Which user is signed in on this browser. Readable by the page so local data
// can be matched to its owner without a network request. Not a credential.
export const DEVICE_USER_COOKIE = "em-uid";

export const DEVICE_USER_COOKIE_OPTIONS = {
  maxAge: 60 * 60 * 24 * 400,
  path: "/",
  sameSite: "lax",
} as const;

export function readDeviceUserId() {
  if (typeof document === "undefined") return null;

  const prefix = `${DEVICE_USER_COOKIE}=`;
  const entry = document.cookie
    .split("; ")
    .find((part) => part.startsWith(prefix));

  return entry ? decodeURIComponent(entry.slice(prefix.length)) : null;
}
