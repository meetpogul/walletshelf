import Link from "next/link";

import { formatCurrency } from "@/features/transactions/domain/format";

import type { Account } from "@/features/accounts/domain/types";

// A sideways row on a phone, a grid with room to spare.
export function AccountBalances({ accounts }: { accounts: Account[] }) {
  return (
    <section aria-labelledby="accounts-heading" className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold" id="accounts-heading">
          Accounts
        </h2>
        <Link
          className="text-primary flex min-h-11 items-center px-1 text-sm font-semibold"
          href="/accounts"
        >
          Manage
        </Link>
      </div>
      {accounts.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No accounts yet. Add your bank account, cash or wallet to start.
        </p>
      ) : (
        <ul
          aria-label="Account balances"
          className="scrollbar-none -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] md:px-0"
          data-testid="mobile-accounts-carousel"
          tabIndex={0}
        >
          {accounts.map((account) => (
            <li
              className="bg-card border-border flex w-40 shrink-0 snap-start flex-col gap-1 rounded-2xl border p-3 shadow-sm md:w-auto"
              data-testid="mobile-account-card"
              key={account.id}
            >
              <span className="truncate text-sm font-semibold">
                {account.name}
              </span>
              <span className="text-muted-foreground truncate text-xs capitalize">
                {account.type.replace("_", " ")}
              </span>
              <span
                className={`truncate text-base font-bold tabular-nums ${account.balance < 0 ? "text-destructive" : ""}`}
              >
                {formatCurrency(account.balance)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
