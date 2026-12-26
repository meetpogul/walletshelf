import { signOutAction } from "@/features/auth/server/actions";
import {
  getDatabase,
  isIndexedDBSupported,
} from "@/platform/indexed-db/config";
import { clearStoredData } from "@/platform/indexed-db/device-data";

export async function signOutFromDevice() {
  if (!navigator.onLine) {
    window.alert("You are offline. Connect to the internet to sign out.");
    return;
  }

  const db = isIndexedDBSupported() ? await getDatabase() : null;
  const unsynced = db ? await db.count("_mutation_queue") : 0;

  if (
    unsynced > 0 &&
    !window.confirm(
      `${unsynced} change(s) on this device have not synced and will be lost. Sign out anyway?`,
    )
  ) {
    return;
  }

  try {
    await signOutAction();
  } catch {
    window.alert("Could not sign out. Check your connection and try again.");
    return;
  }

  if (db) await clearStoredData(db);

  // A full page load also drops everything held in memory.
  window.location.replace("/auth/login");
}
