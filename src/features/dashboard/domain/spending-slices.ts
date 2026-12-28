export type Spending = { name: string; icon: string; total: number };

// One per chart colour.
export const MAX_SLICES = 7;

// The biggest categories get a colour of their own; a long tail is one slice.
export function foldSpending(categories: Spending[]) {
  if (categories.length <= MAX_SLICES) {
    return { shown: categories, rest: [] as Spending[] };
  }

  return {
    shown: categories.slice(0, MAX_SLICES - 1),
    rest: categories.slice(MAX_SLICES - 1),
  };
}

export function formatShare(value: number, whole: number) {
  const share = whole > 0 ? (value / whole) * 100 : 0;

  return share > 0 && share < 1 ? "<1%" : `${Math.round(share)}%`;
}
