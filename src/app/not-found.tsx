import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { StuckScreen } from "@/components/ui/stuck-screen";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <StuckScreen
      description="This address does not lead anywhere. It may be old or mistyped."
      title="Page not found"
    >
      <Button asChild>
        <Link href="/dashboard">Go to home</Link>
      </Button>
      <Button asChild variant="outline">
        <Link href="/transactions">Transactions</Link>
      </Button>
    </StuckScreen>
  );
}
