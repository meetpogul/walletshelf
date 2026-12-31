"use client";

import { Trash2Icon } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useRef } from "react";

import { Button } from "@/components/ui/button";
import { RouteSheet } from "@/components/ui/form-sheet";
import { useAccounts } from "@/features/accounts/hooks/use-accounts";
import { useCategories } from "@/features/categories/hooks/use-categories";
import { useGoals } from "@/features/goals/hooks/use-goals";
import { useProjects } from "@/features/projects/hooks/use-projects";
import { DeleteTransactionForm } from "@/features/transactions/components/delete-transaction-form";
import { TransactionFormContainer } from "@/features/transactions/components/transaction-form";
import { useTransaction } from "@/features/transactions/hooks/use-transactions";

import type { Transaction } from "@/features/transactions/domain/types";

export function EditTransactionSheet({
  transaction,
}: {
  transaction: Transaction;
}) {
  const accounts = useAccounts();
  const categories = useCategories();
  const goals = useGoals();
  const projects = useProjects();
  const router = useRouter();
  const close = () => router.push("/transactions");
  const changed = useRef(false);
  const noteChange = useCallback((value: boolean) => {
    changed.current = value;
  }, []);

  return (
    <RouteSheet
      closeTo="/transactions"
      mayClose={() =>
        !changed.current || window.confirm("Discard your changes?")
      }
      title="Edit transaction"
    >
      <TransactionFormContainer
        accounts={accounts.data ?? []}
        categories={categories.data ?? []}
        goals={goals.data ?? []}
        projects={projects.data ?? []}
        transaction={transaction}
        onSaved={close}
        onTypedChange={noteChange}
      />
      <DeleteTransactionForm onDeleted={close} transaction={transaction}>
        <Button className="w-full" type="submit" variant="outline">
          <Trash2Icon data-icon="inline-start" />
          Delete transaction
        </Button>
      </DeleteTransactionForm>
    </RouteSheet>
  );
}

// The list opens its edit form from "?edit=". One saved page then serves every
// transaction, which an address of its own could not do without a network.
export function EditFromAddress() {
  const id = useSearchParams().get("edit");

  return id ? <EditById id={id} /> : null;
}

function EditById({ id }: { id: string }) {
  const { data } = useTransaction(id);

  return data ? <EditTransactionSheet transaction={data} /> : null;
}
