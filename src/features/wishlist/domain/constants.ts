export const WISHLIST_PRIORITIES = ["low", "medium", "high"] as const;

export const WISHLIST_PRIORITY_LABELS: Record<
  (typeof WISHLIST_PRIORITIES)[number],
  string
> = {
  high: "High",
  low: "Low",
  medium: "Medium",
};
