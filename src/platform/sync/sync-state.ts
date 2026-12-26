// What the status bar and badges show, shared by every page without a context.
export type SyncState = {
  syncing: boolean;
  needsSignIn: boolean;
  notice: string | null;
};

const INITIAL_STATE: SyncState = {
  syncing: false,
  needsSignIn: false,
  notice: null,
};

const NOTICE_MS = 3500;

let state = INITIAL_STATE;
let noticeTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

export function setSyncState(changes: Partial<SyncState>) {
  state = { ...state, ...changes };
  listeners.forEach((listener) => listener());
}

// A short confirmation that survives the drawer or page that caused it.
export function announce(notice: string) {
  clearTimeout(noticeTimer);
  setSyncState({ notice });
  noticeTimer = setTimeout(() => setSyncState({ notice: null }), NOTICE_MS);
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
