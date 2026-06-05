import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  PageSkeleton,
  type PageSkeletonVariant,
} from "@/components/ui/page-skeleton";

const variants: PageSkeletonVariant[] = [
  "dashboard",
  "list",
  "detail",
  "settings",
  "tabbed",
  "cards",
];

describe("PageSkeleton", () => {
  it.each(variants)(
    "renders the %s variant as hidden loading UI",
    (variant) => {
      const { container } = render(<PageSkeleton variant={variant} />);

      expect(screen.getByTestId("page-skeleton")).toHaveAttribute(
        "data-variant",
        variant,
      );
      expect(screen.getByTestId("page-skeleton")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
      const skeletons = container.querySelectorAll('[data-slot="skeleton"]');

      expect(skeletons.length).toBeGreaterThan(0);
    },
  );
});
