import { signOutAction } from "@/features/auth/server/actions";
import {
  getDatabase,
  isIndexedDBSupported,
} from "@/platform/indexed-db/config";
import { clearStoredData } from "@/platform/indexed-db/device-data";
import { forgetSignIn } from "@/platform/supabase/device-user";
import { getQueuedMutations, markSynced } from "@/platform/sync/queue-manager";

// A network that never answers must not keep someone signed in.
const SERVER_WAIT_MS = 5000;

export async function signOutFromDevice() {
  const db = isIndexedDBSupported() ? await getDatabase() : null;
  // This account's only: another person's waiting entries are left alone.
  const waiting = db ? await getQueuedMutations() : [];
  const online = navigator.onLine;
  const count = `${waiting.length} change(s) on this device have not synced`;

  if (
    waiting.length > 0 &&
    !window.confirm(
      online
        ? `${count} and will be lost. Sign out anyway?`
        : `${count}. They stay on this device and are sent when you sign in here again. Sign out?`,
    )
  ) {
    return;
  }

  const reached = online && (await signOutOnServer());
  if (!reached) forgetSignIn();

  if (db) {
    await clearStoredData(db, { keepOutbox: true });
    // Unsent entries are only thrown away when the person was told so.
    if (online) for (const entry of waiting) await markSynced(entry.id);
  }

  // A full page load also drops everything held in memory.
  window.location.replace("/auth/login");
}

async function signOutOnServer() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("too slow")), SERVER_WAIT_MS);
  });

  try {
    await Promise.race([signOutAction(), limit]);
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}
