"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PencilIcon, Trash2Icon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { FormSheet } from "@/components/ui/form-sheet";
import { OfflineActionForm } from "@/components/ui/offline-action-form";
import { NeedsInternet } from "@/components/ui/needs-internet";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { AccountFormContainer } from "@/features/accounts/components/account-form";
import { softDeleteAccountAction } from "@/features/accounts/server/actions";
import { formatCurrency } from "@/features/transactions/domain/format";

import { useAccountBalances } from "../hooks/use-account-balances";

export function AccountsView() {
  const searchParams = useSearchParams();
  const edit = searchParams.get("edit") ?? undefined;
  const {
    data: accounts = [],
    isLoading,
    stored,
    needsInternet,
  } = useAccountBalances();
  // The form changes the stored balance, not the one shown with pending entries.
  const editingAccount = stored?.find((account) => account.id === edit);
  // "Add Account" elsewhere lands here with the form already open.
  const adding = searchParams.get("add") === "1";

  if (isLoading && accounts.length === 0) {
    return <PageSkeleton variant="list" />;
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        action={
          <FormSheet
            closeHref={editingAccount || adding ? "/accounts" : undefined}
            modalId="account"
            noun="account"
            title={editingAccount ? "Edit account" : "Add account"}
          >
            <AccountFormContainer
              account={editingAccount}
              key={editingAccount?.id ?? "new"}
            />
          </FormSheet>
        }
        description="Keep balances simple and current."
        title="Accounts"
      />
      {needsInternet ? (
        <NeedsInternet reason="first-load" />
      ) : accounts.length > 0 ? (
        <div className="grid gap-3 md:grid-cols-2">
          {accounts.map((account) => (
            <Card
              className="overflow-hidden py-0 shadow-sm shadow-black/5"
              key={account.id}
            >
              <CardContent className="flex items-center justify-between gap-3 p-3 sm:p-4">
                <div className="min-w-0">
                  <p className="line-clamp-2 break-words text-sm font-medium">
                    {account.name}
                  </p>
                  <div className="mt-0.5 flex items-center gap-2">
                    <p className="text-muted-foreground text-xs capitalize">
                      {account.type.replace("_", " ")}
                    </p>
                    {account.is_default ? <Badge>Default</Badge> : null}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1 sm:gap-3">
                  <p
                    className={`text-sm font-semibold tabular-nums ${account.balance < 0 ? "text-destructive" : "text-positive"}`}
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
                    confirmMessage={`Delete ${account.name}? Its balance leaves your total. Past transactions stay in your history.`}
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
    </div>
  );
}
