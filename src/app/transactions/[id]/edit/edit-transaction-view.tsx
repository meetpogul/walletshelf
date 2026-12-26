"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, Trash2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { useAccounts } from "@/features/accounts/hooks/use-accounts";
import { useCategories } from "@/features/categories/hooks/use-categories";
import { useGoals } from "@/features/goals/hooks/use-goals";
import { useProjects } from "@/features/projects/hooks/use-projects";
import { TransactionFormContainer } from "@/features/transactions/components/transaction-form";
import { useTransaction } from "@/features/transactions/hooks/use-transactions";
import { DeleteTransactionForm } from "@/features/transactions/components/delete-transaction-form";

export function EditTransactionView({ id }: { id: string }) {
  const accounts = useAccounts();
  const categories = useCategories();
  const goals = useGoals();
  const projects = useProjects();
  const transaction = useTransaction(id);
  const router = useRouter();

  if (transaction.isLoading && !transaction.data) {
    return <PageSkeleton variant="detail" />;
  }

  if (!transaction.data) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
        <BackButton />
        <Card className="shadow-lg shadow-black/5">
          <CardHeader>
            <CardTitle className="text-base">Transaction unavailable</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-sm">
              This transaction is not available in the local cache.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-3 [--form-footer-offset:calc(env(safe-area-inset-bottom)+5.5rem)] md:[--form-footer-offset:0px]">
      <BackButton />
      <Card className="shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Edit transaction</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <TransactionFormContainer
            accounts={accounts.data ?? []}
            categories={categories.data ?? []}
            goals={goals.data ?? []}
            projects={projects.data ?? []}
            transaction={transaction.data}
            onSaved={() => router.push("/transactions")}
          />
          <DeleteTransactionForm
            onDeleted={() => router.push("/transactions")}
            transaction={transaction.data}
          >
            <Button className="w-full" type="submit" variant="outline">
              <Trash2Icon data-icon="inline-start" />
              Delete transaction
            </Button>
          </DeleteTransactionForm>
        </CardContent>
      </Card>
    </div>
  );
}

function BackButton() {
  return (
    <Button asChild className="w-fit" variant="ghost">
      <Link href="/transactions">
        <ArrowLeftIcon data-icon="inline-start" />
        Transactions
      </Link>
    </Button>
  );
}
