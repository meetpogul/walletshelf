import {
  formatCurrency,
  formatCompactCurrency,
} from "@/features/transactions/domain/format";

type MonthOverviewProps = {
  income: number;
  expense: number;
  categories: { name: string; icon: string; total: number }[];
};

// This month at a glance: what came in, what went out and where.
export function MonthOverview({
  income,
  expense,
  categories,
}: MonthOverviewProps) {
  const biggest = categories[0]?.total ?? 0;
  const totals = [
    { label: "In", value: income, tone: "text-teal-700 dark:text-teal-400" },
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
      {categories.length > 0 ? (
        <ul aria-label="Top spending" className="flex flex-col gap-2.5">
          {categories.map((category) => (
            <li className="flex items-center gap-3" key={category.name}>
              <span aria-hidden="true" className="w-6 shrink-0 text-center">
                {category.icon || "•"}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex justify-between gap-3 text-sm">
                  <span className="truncate font-medium">{category.name}</span>
                  <span className="shrink-0 tabular-nums">
                    {formatCurrency(category.total)}
                  </span>
                </span>
                <span
                  aria-hidden="true"
                  className="bg-muted mt-1 block h-1.5 overflow-hidden rounded-full"
                >
                  <span
                    className="bg-primary block h-full rounded-full"
                    style={{ width: `${(category.total / biggest) * 100}%` }}
                  />
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground text-sm">
          No spending recorded this month.
        </p>
      )}
    </section>
  );
}
