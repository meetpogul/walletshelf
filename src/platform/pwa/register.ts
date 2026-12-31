export const SERVICE_WORKER_PATH = "/sw.js";

export type ServiceWorkerStatus =
  | "unsupported"
  | "registered"
  | "updated"
  | "error";

export type ServiceWorkerRegistrationResult =
  | {
      status: Exclude<ServiceWorkerStatus, "error">;
      registration?: ServiceWorkerRegistration;
    }
  | {
      status: "error";
      error: unknown;
    };

import { isNative } from "@/lib/native";

export const isPwaRuntimeSupported = () =>
  typeof window !== "undefined" &&
  "serviceWorker" in navigator &&
  window.isSecureContext &&
  !isNative();

export const isStandaloneDisplayMode = () => {
  if (typeof window === "undefined") {
    return false;
  }

  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
};

export async function registerServiceWorker(
  serviceWorkerPath = SERVICE_WORKER_PATH,
): Promise<ServiceWorkerRegistrationResult> {
  if (!isPwaRuntimeSupported()) {
    return { status: "unsupported" };
  }

  try {
    const registration =
      await navigator.serviceWorker.register(serviceWorkerPath);

    // Fails without a network, which only means there is nothing new yet.
    void Promise.resolve(registration.update()).catch(() => undefined);

    return {
      status: registration.waiting ? "updated" : "registered",
      registration,
    };
  } catch (error) {
    return { status: "error", error };
  }
}

export async function getServiceWorkerRegistration() {
  if (!isPwaRuntimeSupported()) {
    return null;
  }

  return navigator.serviceWorker.getRegistration(SERVICE_WORKER_PATH);
}

export function activateWaitingServiceWorker(
  registration: ServiceWorkerRegistration,
) {
  registration.waiting?.postMessage({ type: "SKIP_WAITING" });
}
