import { readDeviceUserId } from "@/platform/supabase/device-user";

import type { IDBPDatabase } from "idb";
import type { AppDatabaseSchema } from "./config";

const OWNER_KEY = "expense-manager:data-owner";

let switchingOwner: Promise<void> | undefined;

// Removes everything this app stored for the signed-in user. `keepOutbox` keeps
// changes not sent yet: they are tagged with their owner and only shown to them.
export async function clearStoredData(
  db: IDBPDatabase<AppDatabaseSchema>,
  { keepOutbox = false } = {},
) {
  for (const store of Array.from(db.objectStoreNames)) {
    if (keepOutbox && store === "_mutation_queue") continue;
    await db.clear(store);
  }

  await clearPageCaches();
}

// Whose data is on this device, also once the sign-in cookie has expired.
export function readDataOwner() {
  return (
    readDeviceUserId() ?? window.localStorage.getItem(OWNER_KEY) ?? undefined
  );
}

// Data left behind by a different user (for example after their session
// expired) is removed before anything can read it.
export function claimStoredData(db: IDBPDatabase<AppDatabaseSchema>) {
  const userId = readDeviceUserId();
  if (!userId) return switchingOwner;

  const owner = window.localStorage.getItem(OWNER_KEY);
  if (owner !== userId) {
    window.localStorage.setItem(OWNER_KEY, userId);
    if (owner) switchingOwner = clearStoredData(db, { keepOutbox: true });
  }

  return switchingOwner;
}

// Cached pages contain the user's figures; cached scripts and icons do not.
async function clearPageCaches() {
  if (typeof caches === "undefined") return;

  const names = await caches.keys();
  await Promise.all(
    names
      .filter((name) => name.startsWith("runtime-"))
      .map((name) => caches.delete(name)),
  );
}
