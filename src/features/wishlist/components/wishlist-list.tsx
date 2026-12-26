import { CheckCircle2Icon, PencilIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { OfflineActionForm } from "@/components/ui/offline-action-form";
import { WISHLIST_PRIORITY_LABELS } from "@/features/wishlist/domain/constants";
import {
  deleteWishlistItemAction,
  setWishlistPurchasedAction,
} from "@/features/wishlist/server/actions";
import {
  formatCurrency,
  formatDate,
} from "@/features/transactions/domain/format";

import type { WishlistItem } from "@/features/wishlist/domain/types";

type WishlistListProps = {
  items: WishlistItem[];
};

export function WishlistList({ items }: WishlistListProps) {
  if (items.length === 0) {
    return (
      <Empty
        description="Add future purchases and keep priorities visible."
        title="No wishlist items yet"
      />
    );
  }

  return (
    <div className="grid gap-3">
      {items.map((item) => (
        <div
          className="border-border/80 bg-card rounded-lg border p-4 shadow-sm shadow-black/5"
          key={item.id}
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold">{item.name}</h2>
                <Badge>{WISHLIST_PRIORITY_LABELS[item.priority]}</Badge>
                {item.is_purchased ? <Badge>Purchased</Badge> : null}
              </div>
              <p className="text-muted-foreground mt-1 text-xs">
                {item.savings_goals?.name ?? "No linked goal"}
                {item.target_date ? ` - ${formatDate(item.target_date)}` : ""}
              </p>
              {item.url ? (
                <a
                  className="text-primary mt-1 block truncate text-xs"
                  href={item.url}
                  rel="noreferrer"
                  target="_blank"
                >
                  {item.url}
                </a>
              ) : null}
            </div>
            <div className="flex items-center justify-between gap-3 md:justify-end">
              <p className="text-sm font-semibold tabular-nums">
                {formatCurrency(item.amount)}
              </p>
              <div className="flex shrink-0 items-center gap-1">
                <Button asChild size="icon" variant="ghost">
                  <Link
                    aria-label="Edit wishlist item"
                    href={`/planning?section=wishlist&item=${item.id}`}
                  >
                    <PencilIcon />
                  </Link>
                </Button>
                <OfflineActionForm
                  action={setWishlistPurchasedAction}
                  actionName="setWishlistPurchasedAction"
                  invalidateKeys={[["wishlist"], ["goals"]]}
                  store="wishlist"
                >
                  <input name="id" type="hidden" value={item.id} />
                  <input
                    name="goalId"
                    type="hidden"
                    value={item.savings_goal_id ?? ""}
                  />
                  <input
                    name="isPurchased"
                    type="hidden"
                    value={item.is_purchased ? "false" : "true"}
                  />
                  <Button
                    aria-label={
                      item.is_purchased
                        ? "Mark item unpurchased"
                        : "Mark item purchased"
                    }
                    size="icon"
                    type="submit"
                    variant="ghost"
                  >
                    <CheckCircle2Icon />
                  </Button>
                </OfflineActionForm>
                <OfflineActionForm
                  action={deleteWishlistItemAction}
                  actionName="deleteWishlistItemAction"
                  confirmMessage={`Remove ${item.name} from your wishlist?`}
                  invalidateKeys={[["wishlist"], ["goals"]]}
                  store="wishlist"
                >
                  <input name="id" type="hidden" value={item.id} />
                  <input
                    name="goalId"
                    type="hidden"
                    value={item.savings_goal_id ?? ""}
                  />
                  <Button
                    aria-label="Delete wishlist item"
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
      ))}
    </div>
  );
}
