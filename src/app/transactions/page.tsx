import type { Metadata } from "next";

import { AppShell } from "@/components/layout";
import { TransactionsView } from "@/features/transactions/components/transactions-view";

import { EditFromAddress } from "./edit-transaction-sheet";

export const metadata: Metadata = {
  title: "Transactions",
  description:
    "View, filter, and manage all your income and expense transactions.",
};

export default function TransactionsPage() {
  return (
    <AppShell>
      <TransactionsView />
      <EditFromAddress />
    </AppShell>
  );
}
