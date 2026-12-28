import { WifiOffIcon } from "lucide-react";

import { Empty } from "@/components/ui/empty";

const COPY = {
  "first-load": {
    title: "Needs internet for the first load",
    description: "Connect once and it will be saved on this device.",
  },
  feature: {
    title: "Needs internet for this feature",
    description: "Connect to use it. What you have saved still works.",
  },
};

export function NeedsInternet({
  reason = "feature",
  action,
  inline = false,
}: {
  reason?: keyof typeof COPY;
  action?: React.ReactNode;
  inline?: boolean;
}) {
  const { title, description } = COPY[reason];

  if (inline) {
    return (
      <p
        className="text-muted-foreground flex items-center gap-2 text-sm"
        role="status"
      >
        <WifiOffIcon aria-hidden="true" className="size-4 shrink-0" />
        {title}
      </p>
    );
  }

  return (
    <div role="status">
      <Empty action={action} description={description} title={title} />
    </div>
  );
}
