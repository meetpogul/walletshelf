import type { Metadata } from "next";

import { AppShell } from "@/components/layout";
import { AccountsView } from "@/features/accounts/components/accounts-view";

export const metadata: Metadata = {
  title: "Accounts",
  description: "Manage your bank accounts, credit cards, and cash balances.",
};

export default function AccountsPage() {
  return (
    <AppShell>
      <AccountsView />
    </AppShell>
  );
}
