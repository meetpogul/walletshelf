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
import { RecurringRuleFormContainer } from "@/features/recurring/components/recurring-rule-form";
import { RecurringRuleList } from "@/features/recurring/components/recurring-rule-list";
import { useFinanceSchedules } from "@/features/recurring/hooks/use-recurring";
import { ScheduledEventList } from "@/features/scheduler/components/scheduled-event-list";
import { NotificationCenter } from "@/features/scheduler/components/notification-center";
import { useFinanceNotifications } from "@/features/scheduler/hooks/use-notifications";
import { useScheduledEvents } from "@/features/scheduler/hooks/use-scheduled-events";
import { SubscriptionFormContainer } from "@/features/subscriptions/components/subscription-form";
import { SubscriptionList } from "@/features/subscriptions/components/subscription-list";
import { useSubscriptions } from "@/features/subscriptions/hooks/use-subscriptions";
import { cn } from "@/lib/utils";

type AdvancedFinanceSection = "loans" | "debts" | "subscriptions" | "schedules";

const sections: Array<{ id: AdvancedFinanceSection; label: string }> = [
  { id: "loans", label: "Loans" },
  { id: "debts", label: "Debts" },
  { id: "subscriptions", label: "Subscriptions" },
  { id: "schedules", label: "Schedules" },
];

export function AdvancedFinanceView() {
  const searchParams = useSearchParams();
  const activeSection = getAdvancedFinanceSection(searchParams.get("section"));
  const historyView = searchParams.get("view") === "history";
  const accounts = useAccounts();
  const categories = useCategories();
  const loans = useLoans();
  const loanRows = useLoanRows();
  const debts = useDebts();
  const subscriptions = useSubscriptions();
  const schedules = useFinanceSchedules();
  const scheduledEvents = useScheduledEvents();
  const notifications = useFinanceNotifications();
  const accountRows = accounts.data ?? [];
  const categoryRows = categories.data ?? [];
  const loanSummaryRows = useMemo(() => loans.data ?? [], [loans.data]);
  const rawLoanRows = loanRows.data ?? [];
  const debtRows = debts.data ?? [];
  const subscriptionRows = subscriptions.data ?? [];
  const scheduleRows = schedules.data ?? [];
  const eventRows = scheduledEvents.data ?? [];
  const notificationRows = notifications.data ?? [];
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
  const visibleLoans = loanListRows.filter((loan) =>
    historyView
      ? !loan.is_active ||
        loan.status === "closed" ||
        loan.status === "foreclosed"
      : loan.is_active &&
        loan.status !== "closed" &&
        loan.status !== "foreclosed",
  );
  const visibleDebts = debtRows.filter((debt) =>
    historyView
      ? debt.status === "settled" ||
        debt.status === "archived" ||
        debt.is_settled
      : debt.status !== "settled" &&
        debt.status !== "archived" &&
        !debt.is_settled,
  );
  const visibleSubscriptions = subscriptionRows.filter((subscription) =>
    historyView
      ? subscription.status === "cancelled" || !subscription.is_active
      : subscription.status !== "cancelled" && subscription.is_active,
  );
  const visibleSchedules = scheduleRows.filter((schedule) =>
    historyView ? !schedule.is_active : schedule.is_active,
  );
  const editingSchedule = scheduleRows.find(
    (schedule) => schedule.id === searchParams.get("schedule"),
  );
  const isLoading =
    activeSection === "loans"
      ? loans.isLoading && loanSummaryRows.length === 0
      : activeSection === "debts"
        ? debts.isLoading && debtRows.length === 0
        : activeSection === "subscriptions"
          ? subscriptions.isLoading && subscriptionRows.length === 0
          : schedules.isLoading && scheduleRows.length === 0;
  const title =
    activeSection === "loans"
      ? editingLoan
        ? "Edit loan"
        : "Add loan"
      : activeSection === "debts"
        ? editingDebt
          ? "Edit debt"
          : "Add debt"
        : activeSection === "subscriptions"
          ? editingSubscription
            ? "Edit subscription"
            : "Add subscription"
          : editingSchedule
            ? "Edit schedule"
            : "Add schedule";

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
              editingSchedule={editingSchedule}
              editingSubscription={editingSubscription}
            />
          </MobileFormDrawer>
        </div>
        <div className="bg-muted grid w-full grid-cols-4 gap-1 rounded-lg border p-1 sm:w-fit sm:auto-cols-max sm:grid-flow-col sm:grid-cols-none">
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
        <div className="flex items-center gap-1">
          {[
            { history: false, label: "Active" },
            { history: true, label: "History" },
          ].map((view) => (
            <Button
              asChild
              key={view.label}
              size="sm"
              variant={historyView === view.history ? "secondary" : "ghost"}
            >
              <Link
                href={`/advanced-finance?section=${activeSection}${view.history ? "&view=history" : ""}`}
              >
                {view.label}
              </Link>
            </Button>
          ))}
        </div>
        {isLoading ? <PageSkeleton variant="cards" /> : null}
        {!isLoading && activeSection === "loans" ? (
          <LoanList loans={visibleLoans} />
        ) : null}
        {!isLoading && activeSection === "debts" ? (
          <DebtList accounts={accountRows} debts={visibleDebts} />
        ) : null}
        {!isLoading && activeSection === "subscriptions" ? (
          <SubscriptionList
            accounts={accountRows}
            subscriptions={visibleSubscriptions}
          />
        ) : null}
        {!isLoading && activeSection === "schedules" ? (
          <div className="flex flex-col gap-6">
            <NotificationCenter notifications={notificationRows} />
            {eventRows.length > 0 ? (
              <section className="flex flex-col gap-3">
                <div>
                  <h2 className="text-base font-semibold">Needs attention</h2>
                  <p className="text-muted-foreground text-sm">
                    Confirm, skip, or reschedule pending financial events.
                  </p>
                </div>
                <ScheduledEventList
                  accounts={accountRows}
                  categories={categoryRows}
                  events={eventRows}
                />
              </section>
            ) : null}
            <section className="flex flex-col gap-3">
              <div>
                <h2 className="text-base font-semibold">Bills and reminders</h2>
                <p className="text-muted-foreground text-sm">
                  Standard schedules live inside Finance and use the same
                  scheduler as loans, debts, and subscriptions.
                </p>
              </div>
              <RecurringRuleList rules={visibleSchedules} />
            </section>
          </div>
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
              editingSchedule={editingSchedule}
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
  editingSchedule?: Parameters<typeof RecurringRuleFormContainer>[0]["rule"];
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
  editingSchedule,
  editingSubscription,
}: AdvancedFinanceFormProps) {
  if (activeSection === "loans") {
    return <LoanFormContainer accounts={accounts} loan={editingLoan} />;
  }

  if (activeSection === "debts") {
    return <DebtFormContainer accounts={accounts} debt={editingDebt} />;
  }

  if (activeSection === "subscriptions") {
    return (
      <SubscriptionFormContainer
        accounts={accounts}
        categories={categories}
        subscription={editingSubscription}
      />
    );
  }

  return (
    <RecurringRuleFormContainer
      accounts={accounts}
      categories={categories}
      rule={editingSchedule}
    />
  );
}

function getAdvancedFinanceSection(
  section: string | null,
): AdvancedFinanceSection {
  return section === "debts" ||
    section === "subscriptions" ||
    section === "schedules"
    ? section
    : "loans";
}
