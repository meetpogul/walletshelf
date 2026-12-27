"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

import { MissingItem } from "@/components/ui/missing-item";
import { Button } from "@/components/ui/button";
import { RouteSheet } from "@/components/ui/form-sheet";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { useAccounts } from "@/features/accounts/hooks/use-accounts";
import { useCategories } from "@/features/categories/hooks/use-categories";
import { LoanPaymentFormContainer } from "@/features/loans/components/loan-payment-form";
import { useLoan } from "@/features/loans/hooks/use-loans";
import { LoanDetailClientView } from "../loan-detail-client-view";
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
        <MissingItem
          back="Back to loans"
          href="/advanced-finance?section=loans"
          noun="loan"
        />
      </div>
    );
  }

  return (
    <>
      <LoanDetailClientView id={loan.data.id} />
      <RouteSheet
        closeTo={`/advanced-finance/loans/${loan.data.id}`}
        title="Record payment"
      >
        <p className="text-sm font-medium">{loan.data.name}</p>
        <div className="grid grid-cols-3 gap-2">
          <Metric
            label="Outstanding"
            value={formatCurrency(loan.data.outstanding_amount)}
          />
          <Metric label="EMI" value={formatCurrency(loan.data.emi_amount)} />
          <Metric
            label="Paid"
            value={`${Math.round(loan.data.progress.percent)}%`}
          />
        </div>
        <LoanPaymentFormContainer
          accounts={accounts.data ?? []}
          categories={categories.data ?? []}
          loan={loan.data}
        />
      </RouteSheet>
    </>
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
    <div className="min-w-0 rounded-lg border px-2 py-2">
      <p className="text-muted-foreground text-xs">{label}</p>
      <p className="truncate text-sm font-semibold tabular-nums">{value}</p>
    </div>
  );
}
