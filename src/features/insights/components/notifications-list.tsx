import {
  AlertTriangleIcon,
  BellIcon,
  CircleAlertIcon,
  InfoIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Empty } from "@/components/ui/empty";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { INSIGHTS_EMPTY_MESSAGES } from "@/features/insights/domain/constants";
import { cn } from "@/lib/utils";

import type { AlertSeverity, GeneratedAlert } from "../domain/types";

type NotificationsListProps = {
  alerts: GeneratedAlert[];
};

const severityClasses: Record<AlertSeverity, string> = {
  critical: "border-destructive/20 bg-destructive/10 text-destructive",
  info: "border-primary/20 bg-primary/10 text-primary",
  warning: "border-warning/20 bg-warning/10 text-warning",
};

const severityLabels: Record<AlertSeverity, string> = {
  critical: "Urgent",
  info: "Tip",
  warning: "Check",
};

const severityIcons = {
  critical: CircleAlertIcon,
  info: InfoIcon,
  warning: AlertTriangleIcon,
};

export function NotificationsList({ alerts }: NotificationsListProps) {
  return (
    <Card className="shadow-sm shadow-black/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <BellIcon className="size-4" />
          Notifications
        </CardTitle>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <Empty
            description={INSIGHTS_EMPTY_MESSAGES.alerts}
            title="All clear"
          />
        ) : (
          <div className="grid gap-3">
            {alerts.map((alert) => {
              const Icon = severityIcons[alert.severity];

              return (
                <div
                  className="flex items-start gap-3 rounded-lg border p-3"
                  key={alert.id}
                >
                  <div
                    className={cn(
                      "mt-0.5 rounded-md border p-1.5",
                      severityClasses[alert.severity],
                    )}
                  >
                    <Icon className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium">{alert.title}</p>
                      <Badge className={severityClasses[alert.severity]}>
                        {severityLabels[alert.severity]}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground mt-1 text-sm">
                      {alert.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
