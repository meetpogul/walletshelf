"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { MobileFormDrawer } from "@/components/ui/mobile-form-drawer";
import { PageSkeleton } from "@/components/ui/page-skeleton";
import { useAccounts } from "@/features/accounts/hooks/use-accounts";
import { useCategories } from "@/features/categories/hooks/use-categories";
import { RecurringRuleFormContainer } from "@/features/recurring/components/recurring-rule-form";
import { RecurringRuleList } from "@/features/recurring/components/recurring-rule-list";
import { useRecurringRules } from "@/features/recurring/hooks/use-recurring";

export function RecurringView() {
  const searchParams = useSearchParams();
  const accounts = useAccounts();
  const categories = useCategories();
  const rules = useRecurringRules();
  const accountRows = accounts.data ?? [];
  const categoryRows = categories.data ?? [];
  const ruleRows = rules.data ?? [];
  const editingRule = ruleRows.find(
    (rule) => rule.id === searchParams.get("edit"),
  );
  const title = editingRule ? "Edit recurring" : "Add recurring";
  const isLoading = rules.isLoading && ruleRows.length === 0;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-normal">
              Recurring
            </h1>
            <p className="text-muted-foreground text-sm">
              Keep repeating income and expenses visible without the noise.
            </p>
          </div>
          <MobileFormDrawer
            modalId="recurring"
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
            <RecurringForm
              accounts={accountRows}
              categories={categoryRows}
              rule={editingRule}
            />
          </MobileFormDrawer>
        </div>
        {isLoading ? <PageSkeleton variant="cards" /> : null}
        {!isLoading ? <RecurringRuleList rules={ruleRows} /> : null}
      </section>
      <aside id="add-recurring" className="scroll-mt-24 hidden xl:block">
        <Card className="shadow-lg shadow-black/5 xl:sticky xl:top-36">
          <CardHeader>
            <CardTitle className="text-base">{title}</CardTitle>
          </CardHeader>
          <CardContent>
            <RecurringForm
              accounts={accountRows}
              categories={categoryRows}
              rule={editingRule}
            />
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}

type RecurringFormProps = {
  accounts: Parameters<typeof RecurringRuleFormContainer>[0]["accounts"];
  categories: Parameters<typeof RecurringRuleFormContainer>[0]["categories"];
  rule?: Parameters<typeof RecurringRuleFormContainer>[0]["rule"];
};

function RecurringForm({ accounts, categories, rule }: RecurringFormProps) {
  if (accounts.length === 0) {
    return (
      <Empty
        action={
          <Button asChild size="sm">
            <Link href="/accounts">Add account</Link>
          </Button>
        }
        description="Create one account before adding recurring items."
        title="No account yet"
      />
    );
  }

  return (
    <RecurringRuleFormContainer
      accounts={accounts}
      categories={categories}
      rule={rule}
    />
  );
}
