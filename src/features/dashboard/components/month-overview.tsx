import { SpendingDonut } from "@/features/dashboard/components/spending-donut";
import {
  formatCurrency,
  formatCompactCurrency,
} from "@/features/transactions/domain/format";

type MonthOverviewProps = {
  income: number;
  expense: number;
  categories: { name: string; icon: string; total: number }[];
  unaccounted?: number;
};

// This month at a glance: what came in, what went out and where.
export function MonthOverview({
  income,
  expense,
  categories,
  unaccounted = 0,
}: MonthOverviewProps) {
  const totals = [
    { label: "In", value: income, tone: "text-positive" },
    { label: "Out", value: expense, tone: "text-foreground" },
    {
      label: "Left",
      value: income - expense,
      tone: income < expense ? "text-destructive" : "text-foreground",
    },
  ];

  return (
    <section
      aria-labelledby="month-heading"
      className="bg-card border-border flex flex-col gap-4 rounded-2xl border p-4 shadow-sm"
    >
      <h2 className="text-base font-bold" id="month-heading">
        This month
      </h2>
      <dl className="grid grid-cols-3 gap-2">
        {totals.map((total) => (
          <div className="min-w-0" key={total.label}>
            <dt className="text-muted-foreground text-xs">{total.label}</dt>
            <dd
              className={`truncate text-lg font-bold tabular-nums ${total.tone}`}
              title={formatCurrency(total.value)}
            >
              {Math.abs(total.value) >= 100_000
                ? formatCompactCurrency(total.value)
                : formatCurrency(total.value)}
            </dd>
          </div>
        ))}
      </dl>
      {unaccounted ? (
        <p className="text-muted-foreground text-xs">
          Unaccounted, from balance checks:{" "}
          <span className="font-semibold tabular-nums">
            {unaccounted < 0 ? "−" : "+"}
            {formatCurrency(Math.abs(unaccounted))}
          </span>
        </p>
      ) : null}
      {categories.length > 0 ? (
        <SpendingDonut categories={categories} income={income} />
      ) : (
        <p className="text-muted-foreground text-sm">
          No spending recorded this month.
        </p>
      )}
    </section>
  );
}
