export type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
};

let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;
const installPromptListeners: Array<(event: BeforeInstallPromptEvent) => void> =
  [];

// Register immediately to capture the event before React hydrates
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event as BeforeInstallPromptEvent;
    installPromptListeners.forEach((cb) => cb(deferredInstallPrompt!));
  });
}

export function listenForInstallPrompt(
  callback?: (event: BeforeInstallPromptEvent) => void,
) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  if (callback) {
    installPromptListeners.push(callback);
  }

  // If the event already fired, notify immediately
  if (deferredInstallPrompt) {
    callback?.(deferredInstallPrompt);
  }

  return () => {
    if (callback) {
      const idx = installPromptListeners.indexOf(callback);
      if (idx >= 0) installPromptListeners.splice(idx, 1);
    }
  };
}

export function getDeferredInstallPrompt() {
  return deferredInstallPrompt;
}

export async function promptInstall() {
  if (!deferredInstallPrompt) {
    return { available: false as const };
  }

  await deferredInstallPrompt.prompt();
  const choice = await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;

  return {
    available: true as const,
    outcome: choice.outcome,
    platform: choice.platform,
  };
}
