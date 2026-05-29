import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Advanced Finance",
  description: "Track loans, debts, and subscriptions clearly.",
};

import Link from "next/link";
import { PlusIcon } from "lucide-react";

import { AppShell } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getAccounts } from "@/features/accounts/server/queries";
import { getSupabaseAndUser } from "@/features/auth/server/session";
import { getCategories } from "@/features/categories/server/queries";
import { DebtFormContainer } from "@/features/debts/components/debt-form";
import { DebtList } from "@/features/debts/components/debt-list";
import { getDebts } from "@/features/debts/server/queries";
import { LoanFormContainer } from "@/features/loans/components/loan-form";
import { LoanList } from "@/features/loans/components/loan-list";
import { getLoanRows, getLoans } from "@/features/loans/server/queries";
import { SubscriptionFormContainer } from "@/features/subscriptions/components/subscription-form";
import { SubscriptionList } from "@/features/subscriptions/components/subscription-list";
import { getSubscriptions } from "@/features/subscriptions/server/queries";
import { cn } from "@/lib/utils";

type AdvancedFinanceSection = "loans" | "debts" | "subscriptions";

type AdvancedFinancePageProps = {
  searchParams: Promise<{
    debt?: string;
    loan?: string;
    section?: string;
    subscription?: string;
  }>;
};

const sections: Array<{ id: AdvancedFinanceSection; label: string }> = [
  { id: "loans", label: "Loans" },
  { id: "debts", label: "Debts" },
  { id: "subscriptions", label: "Subscriptions" },
];

export default async function AdvancedFinancePage({
  searchParams,
}: AdvancedFinancePageProps) {
  const params = await searchParams;
  const activeSection = getAdvancedFinanceSection(params.section);
  const { supabase } = await getSupabaseAndUser();
  const [accounts, categories, loanSummaries, loanRows, debts, subscriptions] =
    await Promise.all([
      getAccounts(supabase),
      getCategories(supabase),
      getLoans(supabase),
      getLoanRows(supabase),
      getDebts(supabase),
      getSubscriptions(supabase),
    ]);
  const editingLoan = loanRows.find((loan) => loan.id === params.loan);
  const editingDebt = debts.find((debt) => debt.id === params.debt);
  const editingSubscription = subscriptions.find(
    (subscription) => subscription.id === params.subscription,
  );

  return (
    <AppShell>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <section className="flex flex-col gap-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-normal">
                Advanced finance
              </h1>
              <p className="text-muted-foreground text-sm">
                Keep liabilities and recurring commitments easy to scan.
              </p>
            </div>
            <Button asChild className="sm:hidden">
              <Link href="#advanced-finance-form">
                <PlusIcon data-icon="inline-start" />
                Add
              </Link>
            </Button>
          </div>
          <div className="bg-muted grid w-full grid-cols-3 gap-1 rounded-lg border p-1 sm:w-fit sm:auto-cols-max sm:grid-flow-col sm:grid-cols-none">
            {sections.map((section) => (
              <Link
                className={cn(
                  "h-10 rounded-md px-3 py-2 text-center text-sm font-medium transition-colors sm:h-9",
                  activeSection === section.id
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
                href={`/advanced-finance?section=${section.id}`}
                key={section.id}
              >
                {section.label}
              </Link>
            ))}
          </div>
          {activeSection === "loans" ? <LoanList loans={loanSummaries} /> : null}
          {activeSection === "debts" ? <DebtList debts={debts} /> : null}
          {activeSection === "subscriptions" ? (
            <SubscriptionList subscriptions={subscriptions} />
          ) : null}
        </section>
        <aside id="advanced-finance-form" className="scroll-mt-24">
          <Card className="shadow-lg shadow-black/5 xl:sticky xl:top-36">
            <CardHeader>
              <CardTitle className="text-base">
                {activeSection === "loans"
                  ? editingLoan
                    ? "Edit loan"
                    : "Add loan"
                  : activeSection === "debts"
                    ? editingDebt
                      ? "Edit debt"
                      : "Add debt"
                    : editingSubscription
                      ? "Edit subscription"
                      : "Add subscription"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {activeSection === "loans" ? (
                <LoanFormContainer accounts={accounts} loan={editingLoan} />
              ) : null}
              {activeSection === "debts" ? (
                <DebtFormContainer debt={editingDebt} />
              ) : null}
              {activeSection === "subscriptions" ? (
                <SubscriptionFormContainer
                  accounts={accounts}
                  categories={categories}
                  subscription={editingSubscription}
                />
              ) : null}
            </CardContent>
          </Card>
        </aside>
      </div>
    </AppShell>
  );
}

function getAdvancedFinanceSection(
  section: string | undefined,
): AdvancedFinanceSection {
  return section === "debts" || section === "subscriptions" ? section : "loans";
}
