"use client";

import { MonitorSmartphoneIcon, Trash2Icon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { OfflineActionForm } from "@/components/ui/offline-action-form";
import { formatDate } from "@/features/transactions/domain/format";

import { useDeviceTokens } from "../hooks/use-device-tokens";
import { deactivateDeviceTokenAction } from "../server/actions";

export function DeviceManagement() {
  const tokens = useDeviceTokens();
  const activeTokens = (tokens.data ?? []).filter((token) => token.is_active);

  return (
    <details>
      <summary className="inline-flex min-h-10 cursor-pointer list-none items-center gap-2 text-sm font-medium">
        <MonitorSmartphoneIcon className="size-4" />
        Manage notification devices
      </summary>
      <div className="mt-3">
        {activeTokens.length === 0 ? (
          <Empty
            description="Enable push notifications on a device to register it here."
            title="No active devices"
          />
        ) : (
          <div className="divide-y rounded-md border">
            {activeTokens.map((token) => (
              <div
                className="flex items-center justify-between gap-3 p-3"
                key={token.id}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-medium">
                      {token.device_name ?? "Unnamed device"}
                    </p>
                    <Badge>{token.device_type}</Badge>
                  </div>
                  <p className="text-muted-foreground mt-1 text-xs">
                    Refreshed {formatDate(token.last_refreshed_at.slice(0, 10))}
                  </p>
                </div>
                <OfflineActionForm
                  action={deactivateDeviceTokenAction}
                  actionName="deactivateDeviceTokenAction"
                  confirmMessage={`Remove ${token.device_name ?? "this device"} from push notifications?`}
                  invalidateKeys={[["device-tokens"]]}
                  store="device_tokens"
                >
                  <input name="id" type="hidden" value={token.id} />
                  <Button
                    aria-label="Remove notification device"
                    size="icon"
                    type="submit"
                    variant="ghost"
                  >
                    <Trash2Icon />
                  </Button>
                </OfflineActionForm>
              </div>
            ))}
          </div>
        )}
      </div>
    </details>
  );
}
