import type { Metadata } from "next";

import { AppShell } from "@/components/layout";

import { LoanDetailClientView } from "./loan-detail-client-view";

export const metadata: Metadata = {
  title: "Loan Detail",
  description: "Review loan progress and payment history.",
};

type LoanDetailPageProps = {
  params: Promise<{ id: string }>;
};

export function generateStaticParams() {
  return [{ id: "placeholder" }];
}

export default async function LoanDetailPage({ params }: LoanDetailPageProps) {
  const { id } = await params;

  return (
    <AppShell>
      <LoanDetailClientView id={id} />
    </AppShell>
  );
}
