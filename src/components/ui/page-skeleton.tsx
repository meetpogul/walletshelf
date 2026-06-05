import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type PageSkeletonVariant =
  | "dashboard"
  | "list"
  | "detail"
  | "settings"
  | "tabbed"
  | "cards";

type PageSkeletonProps = {
  className?: string;
  variant: PageSkeletonVariant;
};

export function PageSkeleton({ className, variant }: PageSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("w-full", className)}
      data-testid="page-skeleton"
      data-variant={variant}
    >
      {variant === "dashboard" ? <DashboardSkeleton /> : null}
      {variant === "list" ? <ListSkeleton /> : null}
      {variant === "detail" ? <DetailSkeleton /> : null}
      {variant === "settings" ? <SettingsSkeleton /> : null}
      {variant === "tabbed" ? <TabbedSkeleton /> : null}
      {variant === "cards" ? <CardsSkeleton /> : null}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <section className="flex flex-col gap-6">
        <HeaderSkeleton width="w-56" />
        <div className="grid gap-3 md:grid-cols-3">
          {repeat(3).map((key) => (
            <MetricCardSkeleton key={key} />
          ))}
        </div>
        <Card className="shadow-sm shadow-black/5">
          <CardHeader>
            <Skeleton className="h-5 w-40" />
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-56 min-h-56" />
            <div className="flex flex-col gap-3">
              {repeat(5).map((key) => (
                <Skeleton className="h-9" key={key} />
              ))}
            </div>
          </CardContent>
        </Card>
        <RowsCardSkeleton rows={6} />
      </section>
      <aside className="hidden flex-col gap-6 md:flex">
        <FormCardSkeleton />
        <RowsCardSkeleton rows={4} />
      </aside>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <section className="flex flex-col gap-5">
        <HeaderWithActionSkeleton />
        <FilterBarSkeleton />
        <div className="grid gap-3">
          {repeat(7).map((key) => (
            <ListRowSkeleton key={key} />
          ))}
        </div>
      </section>
      <aside className="hidden xl:block">
        <FormCardSkeleton />
      </aside>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      <Skeleton className="h-9 w-32" />
      <Card className="shadow-lg shadow-black/5">
        <CardHeader>
          <Skeleton className="h-5 w-44" />
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {repeat(3).map((key) => (
              <MetricBlockSkeleton key={key} />
            ))}
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {repeat(4).map((key) => (
              <Skeleton className="h-16" key={key} />
            ))}
          </div>
          <RowsCardSkeleton rows={4} />
        </CardContent>
      </Card>
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <HeaderSkeleton width="w-40" />
      <Card className="shadow-sm shadow-black/5">
        <CardHeader>
          <Skeleton className="h-5 w-24" />
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 shrink-0 rounded-lg" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-48 max-w-full" />
              <Skeleton className="h-3 w-28" />
            </div>
          </div>
          <Skeleton className="h-px w-full" />
          {repeat(3).map((key) => (
            <Skeleton className="h-10 w-full" key={key} />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function TabbedSkeleton() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
      <section className="flex flex-col gap-5">
        <HeaderWithActionSkeleton />
        <div className="bg-muted grid w-full grid-cols-3 gap-1 rounded-lg border p-1 sm:w-80">
          {repeat(3).map((key) => (
            <Skeleton className="h-9 rounded-md bg-background/70" key={key} />
          ))}
        </div>
        <div className="grid gap-3">
          {repeat(5).map((key) => (
            <ListRowSkeleton key={key} />
          ))}
        </div>
      </section>
      <aside className="hidden xl:block">
        <FormCardSkeleton />
      </aside>
    </div>
  );
}

function CardsSkeleton() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <section className="flex flex-col gap-5">
        <HeaderWithActionSkeleton />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {repeat(6).map((key) => (
            <MetricCardSkeleton key={key} />
          ))}
        </div>
        <RowsCardSkeleton rows={4} />
      </section>
      <aside className="hidden xl:block">
        <FormCardSkeleton />
      </aside>
    </div>
  );
}

function HeaderSkeleton({ width }: { width: string }) {
  return (
    <div className="flex flex-col gap-2">
      <Skeleton className="h-3 w-28" />
      <Skeleton className={cn("h-8 md:h-10", width)} />
      <Skeleton className="h-4 w-64 max-w-full" />
    </div>
  );
}

function HeaderWithActionSkeleton() {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <HeaderSkeleton width="w-52" />
      <Skeleton className="hidden h-10 w-24 sm:block" />
    </div>
  );
}

function FilterBarSkeleton() {
  return (
    <Card className="shadow-sm shadow-black/5">
      <CardContent className="grid gap-3 pt-0 sm:grid-cols-2 lg:grid-cols-4">
        {repeat(4).map((key) => (
          <Skeleton className="h-10" key={key} />
        ))}
      </CardContent>
    </Card>
  );
}

function MetricCardSkeleton() {
  return (
    <Card className="shadow-sm shadow-black/5">
      <CardContent className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="size-9 rounded-lg" />
        </div>
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-3 w-20" />
      </CardContent>
    </Card>
  );
}

function MetricBlockSkeleton() {
  return (
    <div className="rounded-lg border px-3 py-3">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="mt-2 h-6 w-24" />
    </div>
  );
}

function ListRowSkeleton() {
  return (
    <Card className="overflow-hidden shadow-sm shadow-black/5">
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Skeleton className="size-10 shrink-0 rounded-lg" />
          <div className="flex min-w-0 flex-col gap-2">
            <Skeleton className="h-4 w-40 max-w-full" />
            <Skeleton className="h-3 w-28" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="size-9" />
        </div>
      </CardContent>
    </Card>
  );
}

function RowsCardSkeleton({ rows }: { rows: number }) {
  return (
    <Card className="shadow-sm shadow-black/5">
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-8 w-20" />
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {repeat(rows).map((key) => (
          <Skeleton className="h-12" key={key} />
        ))}
      </CardContent>
    </Card>
  );
}

function FormCardSkeleton() {
  return (
    <Card className="shadow-lg shadow-black/5 xl:sticky xl:top-36">
      <CardHeader>
        <Skeleton className="h-5 w-36" />
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {repeat(5).map((key) => (
          <Skeleton className="h-10" key={key} />
        ))}
        <Skeleton className="h-11" />
      </CardContent>
    </Card>
  );
}

function repeat(count: number) {
  return Array.from({ length: count }, (_, index) => index);
}
