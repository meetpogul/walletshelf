// The icons a category can have. A category stores one of these keys; older
// rows hold an emoji, which is matched to a key when shown.
export const CATEGORY_ICON_KEYS = [
  "food",
  "groceries",
  "coffee",
  "transport",
  "fuel",
  "travel",
  "shopping",
  "home",
  "utilities",
  "internet",
  "phone",
  "health",
  "fitness",
  "care",
  "family",
  "pets",
  "entertainment",
  "subscriptions",
  "education",
  "insurance",
  "emi",
  "taxes",
  "gifts",
  "investments",
  "interest",
  "salary",
  "freelance",
  "business",
  "refunds",
  "money",
  "other",
] as const;

export type CategoryIconKey = (typeof CATEGORY_ICON_KEYS)[number];

const EMOJI: Record<string, CategoryIconKey> = {
  "🍽️": "food",
  "🍔": "food",
  "🚗": "transport",
  "🛍️": "shopping",
  "🏠": "home",
  "💡": "utilities",
  "🏥": "health",
  "🎬": "entertainment",
  "📚": "education",
  "📈": "investments",
  "💰": "salary",
  "💻": "freelance",
  "💵": "money",
  "📦": "other",
  "✈️": "travel",
  "🎁": "gifts",
  "🛒": "groceries",
};

// First match wins, so the narrower words come first.
const NAMES: Array<[RegExp, CategoryIconKey]> = [
  [/grocer|vegetable|kirana/, "groceries"],
  [/food|dining|restaurant|snack/, "food"],
  [/coffee|tea\b/, "coffee"],
  [/fuel|petrol|diesel/, "fuel"],
  [/transport|\bcab\b|\bauto\b|\bbus\b|metro|vehicle/, "transport"],
  [/travel|trip|holiday|flight/, "travel"],
  [/shop|cloth/, "shopping"],
  [/\brent\b|hous|home|maintenance/, "home"],
  [/internet|wifi|broadband/, "internet"],
  [/mobile|phone|recharge/, "phone"],
  [/utilit|electric|water|\bgas\b/, "utilities"],
  [/health|medic|doctor|pharma/, "health"],
  [/gym|fitness|sport/, "fitness"],
  [/\bcare\b|salon|beauty/, "care"],
  [/family|kid|child/, "family"],
  [/\bpets?\b/, "pets"],
  [/subscri/, "subscriptions"],
  [/entertain|movie|game/, "entertainment"],
  [/educat|school|course|book/, "education"],
  [/insur/, "insurance"],
  [/\bemi\b|loan/, "emi"],
  [/tax|\bfees?\b/, "taxes"],
  [/gift|donat/, "gifts"],
  [/invest|mutual|stock/, "investments"],
  [/interest|dividend/, "interest"],
  [/salary|wage/, "salary"],
  [/freelanc/, "freelance"],
  [/business/, "business"],
  [/refund|cashback/, "refunds"],
  [/income|money|cash/, "money"],
];

export function categoryIconKey(
  icon: string | null | undefined,
  name = "",
): CategoryIconKey {
  const stored = icon?.trim() ?? "";
  if ((CATEGORY_ICON_KEYS as readonly string[]).includes(stored)) {
    return stored as CategoryIconKey;
  }
  if (EMOJI[stored]) return EMOJI[stored];

  const lower = name.toLowerCase();

  return NAMES.find(([words]) => words.test(lower))?.[1] ?? "other";
}

// Where a category sits in the quick-pick list: everyday ones first, then the
// rest by name.
const COMMON: CategoryIconKey[] = [
  "food",
  "groceries",
  "transport",
  "shopping",
  "utilities",
  "home",
  "health",
  "fuel",
  "salary",
  "freelance",
  "business",
];

export function byCommonUse<T extends { icon: string | null; name: string }>(
  categories: T[],
) {
  const rank = (category: T) => {
    const at = COMMON.indexOf(categoryIconKey(category.icon, category.name));

    return at < 0 ? COMMON.length : at;
  };

  return [...categories].sort(
    (a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name),
  );
}
