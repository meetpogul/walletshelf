import type { Metadata } from "next";

import { AppShell } from "@/components/layout";

import { EditTransactionView } from "./edit-transaction-view";

export const metadata: Metadata = {
  title: "Edit Transaction",
  description: "Update details for an existing transaction.",
};

type EditTransactionPageProps = {
  params: Promise<{ id: string }>;
};

export function generateStaticParams() {
  return [{ id: "placeholder" }];
}

export default async function EditTransactionPage({
  params,
}: EditTransactionPageProps) {
  const { id } = await params;

  return (
    <AppShell>
      <EditTransactionView id={id} />
    </AppShell>
  );
}
