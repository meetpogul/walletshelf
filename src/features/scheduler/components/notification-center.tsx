"use client";

import Link from "next/link";
import {
  BellIcon,
  CheckCheckIcon,
  CheckIcon,
  HandCoinsIcon,
  LandmarkIcon,
  PercentIcon,
  ReceiptTextIcon,
  RepeatIcon,
  RotateCcwIcon,
  TriangleAlertIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { OfflineActionForm } from "@/components/ui/offline-action-form";
import { cn } from "@/lib/utils";

import {
  groupOverdue,
  groupSummary,
  type NotificationGroup,
} from "../domain/group-notifications";
import {
  notificationHref,
  readableBody,
  sentOn,
} from "../domain/notification-text";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
  retryNotificationAction,
} from "../server/actions";

import type { Notification, NotificationType } from "../domain/types";

const ICONS: Partial<Record<NotificationType, typeof BellIcon>> = {
  debt_repayment: HandCoinsIcon,
  interest_accrual: PercentIcon,
  loan_emi: LandmarkIcon,
  overdue: TriangleAlertIcon,
  recurring_bill: ReceiptTextIcon,
  subscription_renewal: RepeatIcon,
};

export function NotificationCenter({
  notifications,
}: {
  notifications: Notification[];
}) {
  const groups = groupOverdue(notifications);
  const unreadCount = groups.filter(
    (group) => group.unreadIds.length > 0,
  ).length;

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold">Notifications</h2>
            {unreadCount > 0 ? <Badge>{unreadCount} new</Badge> : null}
          </div>
          <p className="text-muted-foreground text-sm">
            Reminders stay listed here even if a phone alert does not arrive.
          </p>
        </div>
        {unreadCount > 0 ? (
          <OfflineActionForm
            action={markAllNotificationsReadAction}
            actionName="markAllNotificationsReadAction"
            invalidateKeys={[["notifications"]]}
            store="notifications"
          >
            <Button className="min-h-11" type="submit" variant="outline">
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
        <div className="border-border divide-y overflow-hidden rounded-xl border">
          {groups.map((group) => (
            <NotificationItem key={group.notification.id} group={group} />
          ))}
        </div>
      )}
    </section>
  );
}

function NotificationItem({ group }: { group: NotificationGroup }) {
  const { notification, count, unreadIds } = group;
  const Icon = ICONS[notification.type] ?? BellIcon;
  const unread = unreadIds.length > 0;

  return (
    <article className={cn("bg-card flex gap-3 p-3", unread && "bg-primary/5")}>
      <div
        className={cn(
          "mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full",
          notification.type === "overdue"
            ? "bg-warning/10 text-warning"
            : "bg-muted",
        )}
      >
        <Icon aria-hidden="true" className="size-4" />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className={cn("text-sm break-words", unread && "font-semibold")}>
          {unread ? (
            <span className="bg-primary mr-2 inline-block size-2 rounded-full align-middle">
              <span className="sr-only">New</span>
            </span>
          ) : null}
          {notification.title}
        </h3>
        <p className="text-muted-foreground mt-1 text-sm break-words">
          {count > 1 ? groupSummary(group) : readableBody(notification.body)}
        </p>
        <div className="flex flex-wrap items-center gap-x-4">
          <span className="text-muted-foreground text-xs">
            {sentOn(notification.created_at)}
          </span>
          {notification.related_entity_type ? (
            <Link
              className="text-primary inline-flex min-h-11 items-center text-sm font-semibold"
              href={notificationHref(notification)}
            >
              Open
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
              <Button
                className="text-muted-foreground min-h-11 px-0"
                type="submit"
                variant="ghost"
              >
                <RotateCcwIcon data-icon="inline-start" />
                Phone alert not sent · Try again
              </Button>
            </OfflineActionForm>
          ) : null}
        </div>
      </div>
      {unread ? (
        <OfflineActionForm
          action={markNotificationReadAction}
          actionName="markNotificationReadAction"
          invalidateKeys={[["notifications"]]}
          store="notifications"
        >
          <input name="id" type="hidden" value={unreadIds.join(",")} />
          <Button
            aria-label={
              count > 1
                ? `Mark ${count} due dates read`
                : "Mark notification read"
            }
            className="size-11"
            size="icon"
            type="submit"
            variant="ghost"
          >
            <CheckIcon />
          </Button>
        </OfflineActionForm>
      ) : null}
    </article>
  );
}
