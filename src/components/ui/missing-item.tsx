"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { NeedsInternet } from "@/components/ui/needs-internet";
import { useOnline } from "@/lib/ui/use-online";

// Shown when the item behind an address is not there. There is a way back.
export function MissingItem({
  noun,
  href,
  back,
}: {
  noun: string;
  href: string;
  back: string;
}) {
  const online = useOnline();
  const action = (
    <Button asChild>
      <Link href={href}>{back}</Link>
    </Button>
  );

  if (!online) return <NeedsInternet action={action} />;

  return (
    <Empty
      action={action}
      description={`It may have been deleted.`}
      title={`We couldn't find this ${noun}`}
    />
  );
}
