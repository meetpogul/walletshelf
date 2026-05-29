import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Loan Payment",
  description: "Record a loan payment and update the linked account.",
};

import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAccounts } from "@/features/accounts/server/queries";
import { getSupabaseAndUser } from "@/features/auth/server/session";
import { getCategories } from "@/features/categories/server/queries";
import { LoanPaymentFormContainer } from "@/features/loans/components/loan-payment-form";
import { getLoanById } from "@/features/loans/server/queries";
import { formatCurrency } from "@/features/transactions/domain/format";

type LoanPaymentPageProps = {
  params: Promise<{ id: string }>;
};

export default async function LoanPaymentPage({ params }: LoanPaymentPageProps) {
  const { id } = await params;
  const { supabase } = await getSupabaseAndUser();
  let loan: Awaited<ReturnType<typeof getLoanById>>;

  try {
    loan = await getLoanById(supabase, id);
  } catch {
    notFound();
  }

  const [accounts, categories] = await Promise.all([
    getAccounts(supabase),
    getCategories(supabase),
  ]);

  return (
    <AppShell>
      <div className="mx-auto grid w-full max-w-5xl gap-6 lg:grid-cols-[1fr_400px]">
        <section className="flex flex-col gap-5">
          <Button asChild className="w-fit" variant="ghost">
            <Link href={`/advanced-finance/loans/${loan.id}`}>
              <ArrowLeftIcon data-icon="inline-start" />
              Loan detail
            </Link>
          </Button>
          <Card>
            <CardHeader>
              <CardTitle>{loan.name}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-3">
              <Metric label="Outstanding" value={formatCurrency(loan.outstanding_amount)} />
              <Metric label="EMI" value={formatCurrency(loan.emi_amount)} />
              <Metric label="Paid" value={`${Math.round(loan.progress.percent)}%`} />
            </CardContent>
          </Card>
        </section>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Record payment</CardTitle>
          </CardHeader>
          <CardContent>
            <LoanPaymentFormContainer
              accounts={accounts}
              categories={categories}
              loan={loan}
            />
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border px-3 py-3">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums">{value}</p>
    </div>
  );
}
