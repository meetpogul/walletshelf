"use client";

import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { LoanDetailView } from "@/features/loans/components/loan-detail";
import { useLoan } from "@/features/loans/hooks/use-loans";

export function LoanDetailClientView({ id }: { id: string }) {
  const loan = useLoan(id);

  if (loan.isLoading && !loan.data) {
    return <PageSkeleton variant="detail" />;
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <Button asChild className="w-fit" variant="ghost">
        <Link href="/advanced-finance?section=loans">
          <ArrowLeftIcon data-icon="inline-start" />
          Loans
        </Link>
      </Button>
      {loan.data ? (
        <LoanDetailView loan={loan.data} />
      ) : (
        <p className="text-muted-foreground text-sm">
          This loan is not available in the local cache.
        </p>
      )}
    </div>
  );
}
