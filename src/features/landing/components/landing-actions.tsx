import { ArrowRightIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { PwaInstallPrompt } from "@/components/ui/pwa-install-prompt";
import { APP_ROUTES } from "@/shared/constants/routes";

export function LandingActions() {
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Button asChild className="group h-12 px-6 text-base">
        <Link href={APP_ROUTES.dashboard}>
          Open web app
          <ArrowRightIcon
            className="transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
            data-icon="inline-end"
          />
        </Link>
      </Button>
      <PwaInstallPrompt variant="button" />
    </div>
  );
}
