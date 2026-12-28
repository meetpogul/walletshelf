import { LoadingShell } from "@/components/layout";
import { PageSkeleton } from "@/components/ui/page-skeleton";

export default function Loading() {
  return (
    <LoadingShell>
      <PageSkeleton variant="dashboard" />
    </LoadingShell>
  );
}
