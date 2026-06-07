"use client";

import Link from "next/link";
import {
  BellIcon,
  CheckCheckIcon,
  CheckIcon,
  RotateCcwIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { OfflineActionForm } from "@/components/ui/offline-action-form";
import { formatDate } from "@/features/transactions/domain/format";
import { cn } from "@/lib/utils";

import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
  retryNotificationAction,
} from "../server/actions";

import type { Notification } from "../domain/types";

export function NotificationCenter({
  notifications,
}: {
  notifications: Notification[];
}) {
  const unreadCount = notifications.filter(
    (notification) => !notification.is_read,
  ).length;

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold">Notifications</h2>
            {unreadCount > 0 ? <Badge>{unreadCount} unread</Badge> : null}
          </div>
          <p className="text-muted-foreground text-sm">
            Push delivery can fail; this in-app history remains authoritative.
          </p>
        </div>
        {unreadCount > 0 ? (
          <OfflineActionForm
            action={markAllNotificationsReadAction}
            actionName="markAllNotificationsReadAction"
            invalidateKeys={[["notifications"]]}
            store="notifications"
          >
            <Button size="sm" type="submit" variant="outline">
              <CheckCheckIcon data-icon="inline-start" />
              Read all
            </Button>
          </OfflineActionForm>
        ) : null}
      </div>
      {notifications.length === 0 ? (
        <Empty
          description="Due dates, renewals, and reminders will appear here."
          title="No notifications"
        />
      ) : (
        <div className="border-border divide-y overflow-hidden rounded-lg border">
          {notifications.map((notification) => (
            <article
              className={cn(
                "bg-card flex gap-3 p-3",
                !notification.is_read && "bg-primary/5",
              )}
              key={notification.id}
            >
              <div className="bg-muted mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full">
                <BellIcon className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3
                    className={cn(
                      "text-sm",
                      !notification.is_read && "font-semibold",
                    )}
                  >
                    {notification.title}
                  </h3>
                  <Badge>{notification.status}</Badge>
                </div>
                <p className="text-muted-foreground mt-1 text-sm">
                  {notification.body}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <span className="text-muted-foreground text-xs">
                    {formatDate(notification.created_at.slice(0, 10))}
                  </span>
                  {notification.related_entity_type ? (
                    <Link
                      className="text-primary text-xs font-medium"
                      href={notificationHref(notification)}
                    >
                      Open in Finance
                    </Link>
                  ) : null}
                  {notification.status === "failed" ? (
                    <OfflineActionForm
                      action={retryNotificationAction}
                      actionName="retryNotificationAction"
                      invalidateKeys={[["notifications"]]}
                      store="notifications"
                    >
                      <input name="id" type="hidden" value={notification.id} />
                      <Button size="sm" type="submit" variant="ghost">
                        <RotateCcwIcon data-icon="inline-start" />
                        Queue retry
                      </Button>
                    </OfflineActionForm>
                  ) : null}
                </div>
              </div>
              {!notification.is_read ? (
                <OfflineActionForm
                  action={markNotificationReadAction}
                  actionName="markNotificationReadAction"
                  invalidateKeys={[["notifications"]]}
                  store="notifications"
                >
                  <input name="id" type="hidden" value={notification.id} />
                  <Button
                    aria-label="Mark notification read"
                    size="icon"
                    type="submit"
                    variant="ghost"
                  >
                    <CheckIcon />
                  </Button>
                </OfflineActionForm>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function notificationHref(notification: Notification) {
  const id = notification.related_entity_id;

  if (notification.related_entity_type === "loan" && id) {
    return `/advanced-finance/loans/${id}`;
  }
  if (notification.related_entity_type === "debt") {
    return "/advanced-finance?section=debts";
  }
  if (notification.related_entity_type === "subscription") {
    return "/advanced-finance?section=subscriptions";
  }
  return "/advanced-finance?section=schedules";
}
