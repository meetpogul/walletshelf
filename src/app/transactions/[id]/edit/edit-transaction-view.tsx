"use client";

import { MissingItem } from "@/components/ui/missing-item";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { TransactionsView } from "@/features/transactions/components/transactions-view";
import { useTransaction } from "@/features/transactions/hooks/use-transactions";

import { EditTransactionSheet } from "../../edit-transaction-sheet";

export function EditTransactionView({ id }: { id: string }) {
  const transaction = useTransaction(id);

  if (transaction.isLoading && !transaction.data) {
    return <PageSkeleton variant="detail" />;
  }

  if (!transaction.data) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
        <MissingItem
          back="Back to transactions"
          href="/transactions"
          noun="transaction"
        />
      </div>
    );
  }

  return (
    <>
      <TransactionsView />
      <EditTransactionSheet transaction={transaction.data} />
    </>
  );
}
