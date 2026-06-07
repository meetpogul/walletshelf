"use client";

import { BellIcon, CheckIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  enablePushNotifications,
  isFirebaseMessagingConfigured,
} from "@/lib/notifications/firebase-messaging";

export function PushNotificationControl() {
  const [status, setStatus] = useState<
    "idle" | "enabling" | "enabled" | "error"
  >("idle");
  const [message, setMessage] = useState("");
  const configured = isFirebaseMessagingConfigured();

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium">Push notifications</p>
          <p className="text-muted-foreground text-xs">
            Register this device for Finance due dates and overdue reminders.
          </p>
        </div>
        <Button
          disabled={
            !configured || status === "enabling" || status === "enabled"
          }
          onClick={async () => {
            setStatus("enabling");
            setMessage("");
            try {
              await enablePushNotifications();
              setStatus("enabled");
              setMessage("This device is registered.");
            } catch (error) {
              setStatus("error");
              setMessage(
                error instanceof Error
                  ? error.message
                  : "Could not enable notifications.",
              );
            }
          }}
          size="sm"
          type="button"
          variant="outline"
        >
          {status === "enabled" ? (
            <CheckIcon data-icon="inline-start" />
          ) : (
            <BellIcon data-icon="inline-start" />
          )}
          {status === "enabling"
            ? "Enabling..."
            : status === "enabled"
              ? "Enabled"
              : "Enable"}
        </Button>
      </div>
      {!configured ? (
        <p className="text-muted-foreground text-xs">
          Firebase web messaging environment variables are not configured.
        </p>
      ) : null}
      {message ? (
        <p
          className={
            status === "error"
              ? "text-destructive text-xs"
              : "text-muted-foreground text-xs"
          }
          role="status"
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
