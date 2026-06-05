import Link from "next/link";
import {
  CalendarCheckIcon,
  PauseCircleIcon,
  PencilIcon,
  PlayCircleIcon,
  Trash2Icon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { OfflineActionForm } from "@/components/ui/offline-action-form";
import {
  BILLING_CYCLE_LABELS,
  SUBSCRIPTION_STATUS_LABELS,
} from "@/features/subscriptions/domain/constants";
import { getSubscriptionStatus } from "@/features/subscriptions/domain/renewal";
import {
  deleteSubscriptionAction,
  renewSubscriptionAction,
  setSubscriptionActiveAction,
} from "@/features/subscriptions/server/actions";
import {
  formatCurrency,
  formatDate,
} from "@/features/transactions/domain/format";
import { cn } from "@/lib/utils";

import type { Subscription } from "@/features/subscriptions/domain/types";

export function SubscriptionList({
  subscriptions,
}: {
  subscriptions: Subscription[];
}) {
  if (subscriptions.length === 0) {
    return (
      <Empty
        description="Add subscriptions to keep renewal dates visible."
        title="No subscriptions yet"
      />
    );
  }

  return (
    <div className="grid gap-3">
      {subscriptions.map((subscription) => {
        const status = getSubscriptionStatus(subscription);

        return (
          <div
            className={cn(
              "border-border/80 bg-card rounded-lg border p-4 shadow-sm shadow-black/5",
              status === "paused" && "opacity-70",
            )}
            key={subscription.id}
          >
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-semibold">{subscription.name}</h2>
                  <Badge>
                    {BILLING_CYCLE_LABELS[subscription.billing_cycle]}
                  </Badge>
                  <Badge>{SUBSCRIPTION_STATUS_LABELS[status]}</Badge>
                </div>
                <p className="text-muted-foreground mt-1 truncate text-xs">
                  Next renewal {formatDate(subscription.next_renewal_date)}
                  {subscription.accounts?.name
                    ? ` - ${subscription.accounts.name}`
                    : ""}
                </p>
              </div>
              <div className="flex items-center justify-between gap-3 md:justify-end">
                <p className="text-sm font-semibold tabular-nums">
                  {formatCurrency(subscription.amount)}
                </p>
                <div className="flex shrink-0 items-center gap-1">
                  <OfflineActionForm
                    action={renewSubscriptionAction}
                    actionName="renewSubscriptionAction"
                    invalidateKeys={[["subscriptions"]]}
                    store="subscriptions"
                  >
                    <input name="id" type="hidden" value={subscription.id} />
                    <Button
                      aria-label="Mark subscription renewed"
                      size="icon"
                      type="submit"
                      variant="ghost"
                    >
                      <CalendarCheckIcon />
                    </Button>
                  </OfflineActionForm>
                  <Button asChild size="icon" variant="ghost">
                    <Link
                      aria-label="Edit subscription"
                      href={`/advanced-finance?section=subscriptions&subscription=${subscription.id}`}
                    >
                      <PencilIcon />
                    </Link>
                  </Button>
                  <OfflineActionForm
                    action={setSubscriptionActiveAction}
                    actionName="setSubscriptionActiveAction"
                    invalidateKeys={[["subscriptions"]]}
                    store="subscriptions"
                  >
                    <input name="id" type="hidden" value={subscription.id} />
                    <input
                      name="isActive"
                      type="hidden"
                      value={subscription.is_active ? "false" : "true"}
                    />
                    <Button
                      aria-label={
                        subscription.is_active
                          ? "Pause subscription"
                          : "Resume subscription"
                      }
                      size="icon"
                      type="submit"
                      variant="ghost"
                    >
                      {subscription.is_active ? (
                        <PauseCircleIcon />
                      ) : (
                        <PlayCircleIcon />
                      )}
                    </Button>
                  </OfflineActionForm>
                  <OfflineActionForm
                    action={deleteSubscriptionAction}
                    actionName="deleteSubscriptionAction"
                    invalidateKeys={[["subscriptions"]]}
                    store="subscriptions"
                  >
                    <input name="id" type="hidden" value={subscription.id} />
                    <Button
                      aria-label="Delete subscription"
                      size="icon"
                      type="submit"
                      variant="ghost"
                    >
                      <Trash2Icon />
                    </Button>
                  </OfflineActionForm>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
