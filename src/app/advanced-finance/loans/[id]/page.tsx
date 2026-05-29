import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Loan Detail",
  description: "Review loan progress and payment history.",
};

import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { getSupabaseAndUser } from "@/features/auth/server/session";
import { LoanDetailView } from "@/features/loans/components/loan-detail";
import { getLoanById } from "@/features/loans/server/queries";

type LoanDetailPageProps = {
  params: Promise<{ id: string }>;
};

export default async function LoanDetailPage({ params }: LoanDetailPageProps) {
  const { id } = await params;
  const { supabase } = await getSupabaseAndUser();
  let loan: Awaited<ReturnType<typeof getLoanById>>;

  try {
    loan = await getLoanById(supabase, id);
  } catch {
    notFound();
  }

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
        <Button asChild className="w-fit" variant="ghost">
          <Link href="/advanced-finance?section=loans">
            <ArrowLeftIcon data-icon="inline-start" />
            Loans
          </Link>
        </Button>
        <LoanDetailView loan={loan} />
      </div>
    </AppShell>
  );
}
