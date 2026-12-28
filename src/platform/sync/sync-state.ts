// What the status bar and badges show, shared by every page without a context.
export type SyncState = {
  syncing: boolean;
  needsSignIn: boolean;
  // Online, but no answer from the server or its database.
  unreachable: boolean;
  notice: string | null;
  // Offered next to the notice while it is shown.
  undo: (() => void) | null;
};

const INITIAL_STATE: SyncState = {
  syncing: false,
  needsSignIn: false,
  unreachable: false,
  notice: null,
  undo: null,
};

const NOTICE_MS = 3500;
const UNDO_MS = 6000;

let state = INITIAL_STATE;
let noticeTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

export function setSyncState(changes: Partial<SyncState>) {
  state = { ...state, ...changes };
  listeners.forEach((listener) => listener());
}

// A short confirmation that survives the drawer or page that caused it.
export function announce(notice: string, undo?: () => void) {
  clearTimeout(noticeTimer);
  setSyncState({ notice, undo: undo ?? null });
  noticeTimer = setTimeout(
    () => setSyncState({ notice: null, undo: null }),
    undo ? UNDO_MS : NOTICE_MS,
  );
}

export function subscribeToSyncState(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

export function getSyncState() {
  return state;
}

export function getServerSyncState() {
  return INITIAL_STATE;
}
