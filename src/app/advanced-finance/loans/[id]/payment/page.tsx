import type { Metadata } from "next";

import { AppShell } from "@/components/layout";

import { LoanPaymentView } from "./loan-payment-view";

export const metadata: Metadata = {
  title: "Loan Payment",
  description: "Record a loan payment and update the linked account.",
};

type LoanPaymentPageProps = {
  params: Promise<{ id: string }>;
};

export function generateStaticParams() {
  return [{ id: "placeholder" }];
}

export default async function LoanPaymentPage({
  params,
}: LoanPaymentPageProps) {
  const { id } = await params;

  return (
    <AppShell>
      <LoanPaymentView id={id} />
    </AppShell>
  );
}
