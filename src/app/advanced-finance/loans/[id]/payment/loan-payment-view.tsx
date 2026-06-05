"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { useAccounts } from "@/features/accounts/hooks/use-accounts";
import { useCategories } from "@/features/categories/hooks/use-categories";
import { LoanPaymentFormContainer } from "@/features/loans/components/loan-payment-form";
import { useLoan } from "@/features/loans/hooks/use-loans";
import { formatCurrency } from "@/features/transactions/domain/format";

export function LoanPaymentView({ id }: { id: string }) {
  const accounts = useAccounts();
  const categories = useCategories();
  const loan = useLoan(id);

  if (loan.isLoading && !loan.data) {
    return <PageSkeleton variant="detail" />;
  }

  if (!loan.data) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
        <BackButton id={id} />
        <p className="text-muted-foreground text-sm">
          This loan is not available in the local cache.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6 lg:grid-cols-[1fr_400px]">
      <section className="flex flex-col gap-5">
        <BackButton id={loan.data.id} />
        <Card>
          <CardHeader>
            <CardTitle>{loan.data.name}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            <Metric
              label="Outstanding"
              value={formatCurrency(loan.data.outstanding_amount)}
            />
            <Metric label="EMI" value={formatCurrency(loan.data.emi_amount)} />
            <Metric
              label="Paid"
              value={`${Math.round(loan.data.progress.percent)}%`}
            />
          </CardContent>
        </Card>
      </section>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Record payment</CardTitle>
        </CardHeader>
        <CardContent>
          <LoanPaymentFormContainer
            accounts={accounts.data ?? []}
            categories={categories.data ?? []}
            loan={loan.data}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function BackButton({ id }: { id: string }) {
  return (
    <Button asChild className="w-fit" variant="ghost">
      <Link href={`/advanced-finance/loans/${id}`}>
        <ArrowLeftIcon data-icon="inline-start" />
        Loan detail
      </Link>
    </Button>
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
