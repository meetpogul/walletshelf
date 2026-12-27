import { WalletCardsIcon } from "lucide-react";
import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// The frame of every signed-out page: the app's name above a titled card.
export function AuthShell({
  children,
  title,
}: {
  children: React.ReactNode;
  title: string;
}) {
  return (
    <main className="bg-background text-foreground flex min-h-svh items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-md flex-col gap-6">
        <div className="flex items-center gap-3">
          <div className="bg-primary text-primary-foreground flex size-10 items-center justify-center rounded-lg">
            <WalletCardsIcon />
          </div>
          <div>
            <p className="text-lg font-semibold">Expense Manager</p>
            <p className="text-muted-foreground text-sm">
              Track money without the noise.
            </p>
          </div>
        </div>
        <Card className="shadow-lg shadow-black/5">
          <CardHeader>
            <CardTitle className="text-2xl tracking-normal">{title}</CardTitle>
          </CardHeader>
          <CardContent>{children}</CardContent>
        </Card>
        <nav
          aria-label="Legal"
          className="text-muted-foreground flex justify-center gap-4 text-sm"
        >
          {(["privacy", "terms"] as const).map((page) => (
            <Link
              className="hover:text-foreground flex min-h-9 items-center capitalize"
              href={`/${page}`}
              key={page}
            >
              {page}
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
