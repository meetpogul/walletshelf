"use client";

import { getApps, initializeApp } from "firebase/app";
import {
  getMessaging,
  getToken,
  isSupported,
  onMessage,
} from "firebase/messaging";

import { emptyActionState } from "@/lib/actions/state";
import { registerDeviceTokenAction } from "@/features/scheduler/server/actions";
import { getPlatform, isNative } from "@/lib/native";
import { getServiceWorkerRegistration, registerServiceWorker } from "@/lib/pwa";

let foregroundListenerStarted = false;
let nativeListenersStarted = false;

export function isFirebaseMessagingConfigured() {
  if (isNative()) {
    return true;
  }

  return Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID &&
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID &&
    process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
  );
}

export async function enablePushNotifications() {
  if (isNative()) {
    return enableNativePushNotifications();
  }

  if (!isFirebaseMessagingConfigured()) {
    throw new Error("Firebase web messaging is not configured.");
  }

  if (!(await isSupported())) {
    throw new Error("Push notifications are not supported on this device.");
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    throw new Error("Notification permission was not granted.");
  }

  let registration = await getServiceWorkerRegistration();
  if (!registration) {
    const result = await registerServiceWorker();
    registration =
      result.status === "error" ? null : (result.registration ?? null);
  }
  if (!registration) {
    throw new Error("The app service worker is not available.");
  }

  const messaging = getMessaging(getFirebaseApp());
  const token = await getToken(messaging, {
    serviceWorkerRegistration: registration,
    vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
  });
  if (!token) {
    throw new Error("Firebase did not return a device token.");
  }

  await persistDeviceToken(token);

  startForegroundMessageListener();
  return token;
}

export async function refreshPushNotificationTokenIfGranted() {
  if (isNative()) {
    const { PushNotifications } = await import("@capacitor/push-notifications");
    const permission = await PushNotifications.checkPermissions();

    if (permission.receive !== "granted") {
      return null;
    }

    const token = await registerNativeToken(PushNotifications);
    await persistDeviceToken(token);
    return token;
  }

  if (
    !isFirebaseMessagingConfigured() ||
    typeof Notification === "undefined" ||
    Notification.permission !== "granted" ||
    !(await isSupported())
  ) {
    return null;
  }

  let registration = await getServiceWorkerRegistration();
  if (!registration) {
    const result = await registerServiceWorker();
    registration =
      result.status === "error" ? null : (result.registration ?? null);
  }
  if (!registration) {
    return null;
  }

  const token = await getToken(getMessaging(getFirebaseApp()), {
    serviceWorkerRegistration: registration,
    vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
  });
  if (!token) {
    return null;
  }

  await persistDeviceToken(token);
  startForegroundMessageListener();
  return token;
}

async function enableNativePushNotifications() {
  const { PushNotifications } = await import("@capacitor/push-notifications");
  let permission = await PushNotifications.checkPermissions();
  if (permission.receive === "prompt") {
    permission = await PushNotifications.requestPermissions();
  }
  if (permission.receive !== "granted") {
    throw new Error("Notification permission was not granted.");
  }

  if (!nativeListenersStarted) {
    nativeListenersStarted = true;
    await PushNotifications.addListener(
      "pushNotificationActionPerformed",
      (action) => {
        const url = String(
          action.notification.data?.url ??
            "/advanced-finance?section=schedules",
        );
        window.location.assign(url);
      },
    );
  }

  const token = await registerNativeToken(PushNotifications);

  await persistDeviceToken(token);
  return token;
}

async function registerNativeToken(
  PushNotifications: typeof import("@capacitor/push-notifications").PushNotifications,
) {
  return new Promise<string>(async (resolve, reject) => {
    const handles: Array<{ remove: () => Promise<void> }> = [];
    let settled = false;
    const finish = async (result: { error: Error } | { token: string }) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      await Promise.allSettled(handles.map((handle) => handle.remove()));
      if ("error" in result) reject(result.error);
      else resolve(result.token);
    };
    const timeout = window.setTimeout(
      () =>
        void finish({
          error: new Error("Native push registration timed out."),
        }),
      20000,
    );

    handles.push(
      await PushNotifications.addListener("registration", (registration) => {
        void finish({ token: registration.value });
      }),
      await PushNotifications.addListener("registrationError", (error) => {
        void finish({
          error: new Error(
            typeof error.error === "string"
              ? error.error
              : "Native push registration failed.",
          ),
        });
      }),
    );
    void PushNotifications.register();
  });
}

export async function startForegroundMessageListener() {
  if (
    foregroundListenerStarted ||
    !isFirebaseMessagingConfigured() ||
    !(await isSupported())
  ) {
    return;
  }

  foregroundListenerStarted = true;
  onMessage(getMessaging(getFirebaseApp()), (payload) => {
    if (Notification.permission !== "granted") return;

    const title = payload.notification?.title ?? "Expense Manager";
    const notification = new Notification(title, {
      body: payload.notification?.body,
      data: payload.data,
      icon: "/icons/icon-192.png",
      tag: payload.data?.scheduledEventId,
    });
    notification.onclick = () => {
      window.focus();
      window.location.assign(
        payload.data?.url ?? "/advanced-finance?section=schedules",
      );
    };
  });
}

function getFirebaseApp() {
  return (
    getApps()[0] ??
    initializeApp({
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    })
  );
}

function deviceType(): "android" | "ios" | "web" {
  const platform = getPlatform();
  return platform === "android" || platform === "ios" ? platform : "web";
}

function deviceName() {
  const platform = getPlatform();
  const navigatorWithClientHints = navigator as Navigator & {
    userAgentData?: { platform?: string };
  };
  return `${platform.toUpperCase()} - ${navigatorWithClientHints.userAgentData?.platform ?? navigator.platform ?? "device"}`;
}

async function persistDeviceToken(token: string) {
  const formData = new FormData();
  formData.set("fcmToken", token);
  formData.set("deviceType", deviceType());
  formData.set("deviceName", deviceName());
  const state = await registerDeviceTokenAction(emptyActionState, formData);

  if (!state.ok) {
    throw new Error(state.message || "Could not register this device.");
  }
}
