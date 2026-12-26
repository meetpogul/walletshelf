"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { MobileFormDrawer } from "@/components/ui/mobile-form-drawer";
import { OfflineActionForm } from "@/components/ui/offline-action-form";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { AccountFormContainer } from "@/features/accounts/components/account-form";
import { softDeleteAccountAction } from "@/features/accounts/server/actions";
import { formatCurrency } from "@/features/transactions/domain/format";

import { useAccountBalances } from "../hooks/use-account-balances";

export function AccountsView() {
  const searchParams = useSearchParams();
  const edit = searchParams.get("edit") ?? undefined;
  const { data: accounts = [], isLoading, stored } = useAccountBalances();
  // The form changes the stored balance, not the one shown with pending entries.
  const editingAccount = stored?.find((account) => account.id === edit);

  if (isLoading && accounts.length === 0) {
    return <PageSkeleton variant="list" />;
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-normal">Accounts</h1>
            <p className="text-muted-foreground text-sm">
              Keep balances simple and current.
            </p>
          </div>
          <MobileFormDrawer
            modalId="account"
            title={editingAccount ? "Edit account" : "Add account"}
            trigger={
              <Button asChild className="sm:hidden">
                <div>
                  <PlusIcon data-icon="inline-start" />
                  Add
                </div>
              </Button>
            }
          >
            <AccountFormContainer account={editingAccount} />
          </MobileFormDrawer>
        </div>
        {accounts.length > 0 ? (
          <div className="grid gap-3">
            {accounts.map((account) => (
              <Card
                className="overflow-hidden shadow-sm shadow-black/5"
                key={account.id}
              >
                <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <div className="min-w-0">
                    <div className="flex min-w-0 items-center gap-2">
                      <p className="truncate text-sm font-medium">
                        {account.name}
                      </p>
                      {account.is_default ? <Badge>Default</Badge> : null}
                    </div>
                    <p className="text-muted-foreground text-xs capitalize">
                      {account.type.replace("_", " ")}
                    </p>
                  </div>
                  <div className="flex min-w-0 items-center justify-between gap-2 sm:shrink-0 sm:justify-end sm:gap-3">
                    <p
                      className={`text-sm font-semibold tabular-nums ${account.balance < 0 ? "text-rose-600" : "text-teal-600"}`}
                    >
                      {formatCurrency(account.balance)}
                    </p>
                    <Button asChild size="icon" variant="ghost">
                      <Link
                        aria-label={`Edit ${account.name}`}
                        href={`/accounts?edit=${account.id}`}
                      >
                        <PencilIcon />
                      </Link>
                    </Button>
                    <OfflineActionForm
                      action={softDeleteAccountAction}
                      actionName="softDeleteAccountAction"
                      invalidateKeys={[["accounts"], ["dashboard"]]}
                      store="accounts"
                    >
                      <input name="id" type="hidden" value={account.id} />
                      <Button
                        aria-label={`Delete ${account.name}`}
                        size="icon"
                        type="submit"
                        variant="ghost"
                      >
                        <Trash2Icon />
                      </Button>
                    </OfflineActionForm>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Empty
            description="Add a wallet, bank account, UPI account, or card to start tracking."
            title="No accounts yet"
          />
        )}
      </section>
      <aside id="account-form" className="scroll-mt-24 hidden xl:block">
        <Card className="shadow-lg shadow-black/5 xl:sticky xl:top-36">
          <CardHeader>
            <CardTitle className="text-base">
              {editingAccount ? "Edit account" : "Add account"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <AccountFormContainer account={editingAccount} />
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
