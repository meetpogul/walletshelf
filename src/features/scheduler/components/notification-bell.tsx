"use client";

import Link from "next/link";
import { BellIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

import { groupOverdue } from "../domain/group-notifications";
import { useFinanceNotifications } from "../hooks/use-notifications";

export function NotificationBell() {
  const notifications = useFinanceNotifications();
  const unread = groupOverdue(notifications.data ?? []).filter(
    (group) => group.unreadIds.length > 0,
  ).length;

  return (
    <Button
      asChild
      aria-label={
        unread > 0 ? `Notifications, ${unread} unread` : "Notifications"
      }
      className="relative"
      size="icon"
      variant="ghost"
    >
      <Link href="/advanced-finance?section=schedules">
        <BellIcon />
        {unread > 0 ? (
          <span className="bg-primary text-primary-foreground absolute right-0 top-0 flex min-w-4 -translate-y-0.5 translate-x-0.5 items-center justify-center rounded-full px-1 text-[10px] font-semibold">
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </Link>
    </Button>
  );
}
