import type { Metadata } from "next";

import { AppShell } from "@/components/layout";

import { SettingsView } from "./settings-view";

export const metadata: Metadata = {
  title: "Settings",
  description: "Configure your Expense Manager preferences, data, and profile.",
};

export default function SettingsPage() {
  return (
    <AppShell>
      <SettingsView />
    </AppShell>
  );
}
