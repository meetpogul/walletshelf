"use client";

import Link from "next/link";
import {
  XCircleIcon,
  PauseCircleIcon,
  PencilIcon,
  PlayCircleIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { OfflineActionForm } from "@/components/ui/offline-action-form";
import { Select } from "@/components/ui/select";
import {
  BILLING_CYCLE_LABELS,
  SUBSCRIPTION_STATUS_LABELS,
} from "@/features/subscriptions/domain/constants";
import { getSubscriptionStatus } from "@/features/subscriptions/domain/renewal";
import {
  cancelSubscriptionAction,
  setSubscriptionActiveAction,
} from "@/features/subscriptions/server/actions";
import {
  formatCurrency,
  formatDate,
} from "@/features/transactions/domain/format";
import { cn } from "@/lib/utils";

import type { Subscription } from "@/features/subscriptions/domain/types";
import type { Account } from "@/features/accounts/domain/types";

export function SubscriptionList({
  accounts = [],
  subscriptions,
}: {
  accounts?: Account[];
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
              status !== "active" && "opacity-70",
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
                {subscription.foreign_currency &&
                subscription.foreign_amount ? (
                  <p className="text-muted-foreground mt-1 text-xs">
                    {subscription.foreign_currency}{" "}
                    {subscription.foreign_amount}
                  </p>
                ) : null}
              </div>
              <div className="flex items-center justify-between gap-3 md:justify-end">
                <p className="text-sm font-semibold tabular-nums">
                  {formatCurrency(subscription.amount)}
                </p>
                <div className="flex shrink-0 items-center gap-1">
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
                </div>
              </div>
            </div>
            {status !== "cancelled" ? (
              <details className="border-border mt-3 border-t pt-3">
                <summary className="text-muted-foreground hover:text-foreground inline-flex min-h-9 cursor-pointer list-none items-center gap-2 text-sm font-medium">
                  <XCircleIcon className="size-4" />
                  Cancel subscription
                </summary>
                <OfflineActionForm
                  action={cancelSubscriptionAction}
                  actionName="cancelSubscriptionAction"
                  className="mt-3 grid gap-3 sm:grid-cols-2"
                  invalidateKeys={[
                    ["accounts"],
                    ["schedules"],
                    ["subscriptions"],
                    ["transactions"],
                  ]}
                  confirmMessage={`Cancel ${subscription.name}? Its schedule will stop and any entered refund or fee will be posted to the selected account.`}
                  store="subscriptions"
                >
                  <input name="id" type="hidden" value={subscription.id} />
                  <Select
                    aria-label="Cancellation adjustment"
                    defaultValue="none"
                    name="adjustmentType"
                  >
                    <option value="none">No refund or fee</option>
                    <option value="refund">Refund received</option>
                    <option value="fee">Cancellation fee</option>
                  </Select>
                  <Select
                    aria-label="Cancellation account"
                    defaultValue={subscription.account_id ?? ""}
                    name="accountId"
                  >
                    <option value="">Choose account if needed</option>
                    {accounts.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.name}
                      </option>
                    ))}
                  </Select>
                  <Input
                    aria-label="Cancellation adjustment amount"
                    inputMode="decimal"
                    name="adjustmentAmount"
                    placeholder="Refund or fee amount"
                  />
                  <Input
                    aria-label="Cancellation note"
                    name="note"
                    placeholder="Optional note"
                  />
                  <Button
                    className="sm:col-span-2"
                    type="submit"
                    variant="destructive"
                  >
                    <XCircleIcon data-icon="inline-start" />
                    Confirm cancellation
                  </Button>
                </OfflineActionForm>
              </details>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
