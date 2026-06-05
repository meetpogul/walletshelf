"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PlusIcon } from "lucide-react";
import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MobileFormDrawer } from "@/components/ui/mobile-form-drawer";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { useAccounts } from "@/features/accounts/hooks/use-accounts";
import { useCategories } from "@/features/categories/hooks/use-categories";
import { DebtFormContainer } from "@/features/debts/components/debt-form";
import { DebtList } from "@/features/debts/components/debt-list";
import { useDebts } from "@/features/debts/hooks/use-debts";
import { LoanFormContainer } from "@/features/loans/components/loan-form";
import { LoanList } from "@/features/loans/components/loan-list";
import { calculateLoanProgress } from "@/features/loans/domain/progress";
import { useLoanRows, useLoans } from "@/features/loans/hooks/use-loans";
import { SubscriptionFormContainer } from "@/features/subscriptions/components/subscription-form";
import { SubscriptionList } from "@/features/subscriptions/components/subscription-list";
import { useSubscriptions } from "@/features/subscriptions/hooks/use-subscriptions";
import { cn } from "@/lib/utils";

type AdvancedFinanceSection = "loans" | "debts" | "subscriptions";

const sections: Array<{ id: AdvancedFinanceSection; label: string }> = [
  { id: "loans", label: "Loans" },
  { id: "debts", label: "Debts" },
  { id: "subscriptions", label: "Subscriptions" },
];

export function AdvancedFinanceView() {
  const searchParams = useSearchParams();
  const activeSection = getAdvancedFinanceSection(searchParams.get("section"));
  const accounts = useAccounts();
  const categories = useCategories();
  const loans = useLoans();
  const loanRows = useLoanRows();
  const debts = useDebts();
  const subscriptions = useSubscriptions();
  const accountRows = accounts.data ?? [];
  const categoryRows = categories.data ?? [];
  const loanSummaryRows = useMemo(() => loans.data ?? [], [loans.data]);
  const rawLoanRows = loanRows.data ?? [];
  const debtRows = debts.data ?? [];
  const subscriptionRows = subscriptions.data ?? [];
  const loanListRows = useMemo(
    () =>
      loanSummaryRows.map((loan) => ({
        ...loan,
        progress: calculateLoanProgress(loan),
      })),
    [loanSummaryRows],
  );
  const editingLoan = rawLoanRows.find(
    (loan) => loan.id === searchParams.get("loan"),
  );
  const editingDebt = debtRows.find(
    (debt) => debt.id === searchParams.get("debt"),
  );
  const editingSubscription = subscriptionRows.find(
    (subscription) => subscription.id === searchParams.get("subscription"),
  );
  const isLoading =
    activeSection === "loans"
      ? loans.isLoading && loanSummaryRows.length === 0
      : activeSection === "debts"
        ? debts.isLoading && debtRows.length === 0
        : subscriptions.isLoading && subscriptionRows.length === 0;
  const title =
    activeSection === "loans"
      ? editingLoan
        ? "Edit loan"
        : "Add loan"
      : activeSection === "debts"
        ? editingDebt
          ? "Edit debt"
          : "Add debt"
        : editingSubscription
          ? "Edit subscription"
          : "Add subscription";

  return (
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
          <MobileFormDrawer
            modalId={activeSection}
            title={title}
            trigger={
              <Button asChild className="sm:hidden">
                <div>
                  <PlusIcon data-icon="inline-start" />
                  Add
                </div>
              </Button>
            }
          >
            <AdvancedFinanceForm
              accounts={accountRows}
              activeSection={activeSection}
              categories={categoryRows}
              editingDebt={editingDebt}
              editingLoan={editingLoan}
              editingSubscription={editingSubscription}
            />
          </MobileFormDrawer>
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
        {isLoading ? <PageSkeleton variant="cards" /> : null}
        {!isLoading && activeSection === "loans" ? (
          <LoanList loans={loanListRows} />
        ) : null}
        {!isLoading && activeSection === "debts" ? (
          <DebtList debts={debtRows} />
        ) : null}
        {!isLoading && activeSection === "subscriptions" ? (
          <SubscriptionList subscriptions={subscriptionRows} />
        ) : null}
      </section>
      <aside
        id="advanced-finance-form"
        className="scroll-mt-24 hidden xl:block"
      >
        <Card className="shadow-lg shadow-black/5 xl:sticky xl:top-36">
          <CardHeader>
            <CardTitle className="text-base">{title}</CardTitle>
          </CardHeader>
          <CardContent>
            <AdvancedFinanceForm
              accounts={accountRows}
              activeSection={activeSection}
              categories={categoryRows}
              editingDebt={editingDebt}
              editingLoan={editingLoan}
              editingSubscription={editingSubscription}
            />
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}

type AdvancedFinanceFormProps = {
  accounts: Parameters<typeof LoanFormContainer>[0]["accounts"];
  activeSection: AdvancedFinanceSection;
  categories: Parameters<typeof SubscriptionFormContainer>[0]["categories"];
  editingDebt?: Parameters<typeof DebtFormContainer>[0]["debt"];
  editingLoan?: Parameters<typeof LoanFormContainer>[0]["loan"];
  editingSubscription?: Parameters<
    typeof SubscriptionFormContainer
  >[0]["subscription"];
};

function AdvancedFinanceForm({
  accounts,
  activeSection,
  categories,
  editingDebt,
  editingLoan,
  editingSubscription,
}: AdvancedFinanceFormProps) {
  if (activeSection === "loans") {
    return <LoanFormContainer accounts={accounts} loan={editingLoan} />;
  }

  if (activeSection === "debts") {
    return <DebtFormContainer debt={editingDebt} />;
  }

  return (
    <SubscriptionFormContainer
      accounts={accounts}
      categories={categories}
      subscription={editingSubscription}
    />
  );
}

function getAdvancedFinanceSection(
  section: string | null,
): AdvancedFinanceSection {
  return section === "debts" || section === "subscriptions" ? section : "loans";
}
